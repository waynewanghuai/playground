import asyncio
import os
import signal

from .certstore import CertStore
from .config import Config
from .handler import handle_client
from .logger import ProxyLogger


async def run_proxy(config: Config):
    """Start the proxy server."""
    # Validate CA files exist
    if not os.path.exists(config.ca_cert_path):
        raise FileNotFoundError(f'CA certificate not found: {config.ca_cert_path}')
    if not os.path.exists(config.ca_key_path):
        raise FileNotFoundError(f'CA key not found: {config.ca_key_path}')

    certstore = CertStore(config.ca_cert_path, config.ca_key_path, config.cert_cache_dir)
    logger = ProxyLogger(config.log_file, config.body_preview_size)

    async def on_client(reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
        asyncio.create_task(handle_client(reader, writer, config, certstore, logger))

    server = await asyncio.start_server(on_client, config.listen_host, config.listen_port)

    addrs = ', '.join(str(s.getsockname()) for s in server.sockets)
    logger.log_info(f'Proxy server listening on {addrs}')
    logger.log_info(f'CA cert: {config.ca_cert_path}')
    logger.log_info(f'Cert cache: {config.cert_cache_dir}')

    # Graceful shutdown on SIGINT/SIGTERM
    loop = asyncio.get_event_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(sig, server.close)

    async with server:
        await server.serve_forever()
