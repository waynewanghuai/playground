import asyncio
import ssl
import time
from urllib.parse import urlparse

from .certstore import CertStore
from .config import Config
from .http_parser import HttpRequest, HttpResponse
from .logger import ProxyLogger


async def handle_client(reader: asyncio.StreamReader, writer: asyncio.StreamWriter,
                        config: Config, certstore: CertStore, logger: ProxyLogger):
    """Handle a single client connection."""
    client_addr = writer.get_extra_info('peername')
    client_str = f'{client_addr[0]}:{client_addr[1]}' if client_addr else 'unknown'

    try:
        # Read the initial request
        request = await HttpRequest.read_from_stream(reader)
        if request is None:
            return

        if request.method == 'CONNECT':
            await _handle_connect(reader, writer, request, config, certstore, logger, client_str)
        else:
            await _handle_http(reader, writer, request, config, logger, client_str)
    except Exception as e:
        logger.log_error(f'Error handling {client_str}: {e}')
    finally:
        try:
            writer.close()
            await writer.wait_closed()
        except Exception:
            pass


async def _handle_http(reader: asyncio.StreamReader, writer: asyncio.StreamWriter,
                       request: HttpRequest, config: Config, logger: ProxyLogger,
                       client_str: str):
    """Handle plain HTTP proxy request."""
    request_id = logger.new_id()
    start_time = time.monotonic()

    # Parse target from absolute URL
    parsed = urlparse(request.url)
    host = parsed.hostname or ''
    port = parsed.port or 80

    logger.log_request(request_id, request.method, request.url,
                       request.headers_dict(), request.body, client_str)

    try:
        # Connect to upstream
        up_reader, up_writer = await asyncio.open_connection(host, port)

        # Rewrite request line to relative URL
        relative_url = parsed.path or '/'
        if parsed.query:
            relative_url += f'?{parsed.query}'

        # Build and send request
        req_line = f'{request.method} {relative_url} {request.version}\r\n'
        headers = request.raw_header.decode('latin-1').split('\r\n', 1)[1]
        up_writer.write(f'{req_line}{headers}'.encode('latin-1'))
        if request.body:
            up_writer.write(request.body)
        await up_writer.drain()

        # Read response
        response = await HttpResponse.read_from_stream(up_reader)
        if response:
            duration = (time.monotonic() - start_time) * 1000
            logger.log_response(request_id, response.status_code,
                                response.headers_dict(), response.body, duration)

            # Forward response to client
            writer.write(response.raw_header)
            if response.body:
                writer.write(response.body)
            await writer.drain()

        up_writer.close()
        await up_writer.wait_closed()
    except Exception as e:
        logger.log_error(f'HTTP proxy error: {e}')


async def _handle_connect(reader: asyncio.StreamReader, writer: asyncio.StreamWriter,
                          request: HttpRequest, config: Config, certstore: CertStore,
                          logger: ProxyLogger, client_str: str):
    """Handle HTTPS CONNECT tunnel with MITM."""
    # Parse host:port from CONNECT target
    target = request.url
    if ':' in target:
        host, port_str = target.rsplit(':', 1)
        port = int(port_str)
    else:
        host = target
        port = 443

    # Send 200 Connection Established
    writer.write(b'HTTP/1.1 200 Connection Established\r\n\r\n')
    await writer.drain()

    # Generate cert for the target host
    try:
        cert_path, key_path = await certstore.get_cert(host)
    except Exception as e:
        logger.log_error(f'Cert generation failed for {host}: {e}')
        return

    # Upgrade client connection to TLS (server side)
    server_ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    server_ctx.load_cert_chain(cert_path, key_path)
    server_ctx.set_alpn_protocols(['http/1.1'])

    try:
        # Use start_tls to upgrade the existing connection
        transport = writer.transport
        protocol = transport.get_protocol()
        loop = asyncio.get_event_loop()
        new_transport = await loop.start_tls(transport, protocol, server_ctx, server_side=True)

        # Rebuild reader/writer with the new TLS transport
        client_reader = asyncio.StreamReader()
        client_protocol = asyncio.StreamReaderProtocol(client_reader)
        client_reader.set_transport(new_transport)
        new_transport.set_protocol(client_protocol)
        # Feed any buffered data
        client_writer = asyncio.StreamWriter(new_transport, client_protocol, client_reader, loop)
    except Exception as e:
        logger.log_error(f'TLS handshake with client failed for {host}: {e}')
        return

    # Now relay decrypted HTTP traffic
    try:
        while True:
            request_id = logger.new_id()
            start_time = time.monotonic()

            # Read request from client (over TLS)
            req = await HttpRequest.read_from_stream(client_reader)
            if req is None:
                break

            url = f'https://{host}{req.url}'
            logger.log_request(request_id, req.method, url,
                               req.headers_dict(), req.body, client_str)

            # Connect to upstream over TLS
            upstream_ctx = ssl.create_default_context()
            try:
                up_reader, up_writer = await asyncio.open_connection(host, port, ssl=upstream_ctx)
            except Exception as e:
                logger.log_error(f'Upstream connection to {host}:{port} failed: {e}')
                break

            # Forward request to upstream
            up_writer.write(req.raw_header)
            if req.body:
                up_writer.write(req.body)
            await up_writer.drain()

            # Read response from upstream
            resp = await HttpResponse.read_from_stream(up_reader)
            if resp is None:
                up_writer.close()
                break

            duration = (time.monotonic() - start_time) * 1000
            logger.log_response(request_id, resp.status_code,
                                resp.headers_dict(), resp.body, duration)

            # Forward response to client
            client_writer.write(resp.raw_header)
            if resp.body:
                client_writer.write(resp.body)
            await client_writer.drain()

            up_writer.close()
            await up_writer.wait_closed()

            # Check if connection should persist
            conn_header = req.get_header('connection') or ''
            proxy_conn = req.get_header('proxy-connection') or ''
            if 'close' in conn_header.lower() or 'close' in proxy_conn.lower():
                break

    except (ConnectionError, asyncio.IncompleteReadError, BrokenPipeError):
        pass
    except Exception as e:
        logger.log_error(f'MITM relay error for {host}: {e}')
    finally:
        try:
            client_writer.close()
        except Exception:
            pass
