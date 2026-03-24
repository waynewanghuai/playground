import asyncio
from typing import Optional

MAX_HEADER_SIZE = 65536
MAX_BODY_CAPTURE = 1024 * 1024  # 1MB


class HttpRequest:
    def __init__(self):
        self.method: str = ''
        self.url: str = ''
        self.version: str = ''
        self.headers: list[tuple[str, str]] = []
        self.body: bytes = b''
        self.raw_header: bytes = b''

    @classmethod
    async def read_from_stream(cls, reader: asyncio.StreamReader) -> Optional['HttpRequest']:
        req = cls()
        try:
            # Read until end of headers
            header_data = await reader.readuntil(b'\r\n\r\n')
        except (asyncio.IncompleteReadError, asyncio.LimitOverrunError, ConnectionError):
            return None

        req.raw_header = header_data
        lines = header_data.decode('latin-1').split('\r\n')

        # Parse request line
        if not lines:
            return None
        parts = lines[0].split(' ', 2)
        if len(parts) < 2:
            return None
        req.method = parts[0]
        req.url = parts[1]
        req.version = parts[2] if len(parts) > 2 else 'HTTP/1.1'

        # Parse headers
        for line in lines[1:]:
            if ':' in line:
                name, _, value = line.partition(':')
                req.headers.append((name.strip(), value.strip()))

        # Read body based on Content-Length
        content_length = req.get_header('content-length')
        if content_length and content_length.isdigit():
            length = int(content_length)
            if length > 0:
                req.body = await reader.readexactly(min(length, MAX_BODY_CAPTURE))
                if length > MAX_BODY_CAPTURE:
                    # Drain remaining
                    remaining = length - MAX_BODY_CAPTURE
                    while remaining > 0:
                        chunk = await reader.read(min(remaining, 65536))
                        if not chunk:
                            break
                        remaining -= len(chunk)

        return req

    def get_header(self, name: str) -> Optional[str]:
        name_lower = name.lower()
        for h_name, h_value in self.headers:
            if h_name.lower() == name_lower:
                return h_value
        return None

    def headers_dict(self) -> dict[str, str]:
        return {name: value for name, value in self.headers}


class HttpResponse:
    def __init__(self):
        self.version: str = ''
        self.status_code: int = 0
        self.reason: str = ''
        self.headers: list[tuple[str, str]] = []
        self.body: bytes = b''
        self.raw_header: bytes = b''

    @classmethod
    async def read_from_stream(cls, reader: asyncio.StreamReader) -> Optional['HttpResponse']:
        resp = cls()
        try:
            header_data = await reader.readuntil(b'\r\n\r\n')
        except (asyncio.IncompleteReadError, asyncio.LimitOverrunError, ConnectionError):
            return None

        resp.raw_header = header_data
        lines = header_data.decode('latin-1').split('\r\n')

        if not lines:
            return None
        parts = lines[0].split(' ', 2)
        if len(parts) < 2:
            return None
        resp.version = parts[0]
        try:
            resp.status_code = int(parts[1])
        except ValueError:
            return None
        resp.reason = parts[2] if len(parts) > 2 else ''

        for line in lines[1:]:
            if ':' in line:
                name, _, value = line.partition(':')
                resp.headers.append((name.strip(), value.strip()))

        # Read body
        transfer_encoding = resp.get_header('transfer-encoding')
        content_length = resp.get_header('content-length')

        if transfer_encoding and 'chunked' in transfer_encoding.lower():
            resp.body = await cls._read_chunked(reader)
        elif content_length and content_length.isdigit():
            length = int(content_length)
            if length > 0:
                resp.body = await reader.readexactly(min(length, MAX_BODY_CAPTURE))
                if length > MAX_BODY_CAPTURE:
                    remaining = length - MAX_BODY_CAPTURE
                    while remaining > 0:
                        chunk = await reader.read(min(remaining, 65536))
                        if not chunk:
                            break
                        remaining -= len(chunk)

        return resp

    @staticmethod
    async def _read_chunked(reader: asyncio.StreamReader) -> bytes:
        body = b''
        while True:
            try:
                size_line = await reader.readuntil(b'\r\n')
                size = int(size_line.strip(), 16)
                if size == 0:
                    await reader.readuntil(b'\r\n')  # trailing CRLF
                    break
                chunk = await reader.readexactly(size)
                await reader.readuntil(b'\r\n')  # chunk trailing CRLF
                if len(body) < MAX_BODY_CAPTURE:
                    body += chunk[:MAX_BODY_CAPTURE - len(body)]
            except (asyncio.IncompleteReadError, ValueError, ConnectionError):
                break
        return body

    def get_header(self, name: str) -> Optional[str]:
        name_lower = name.lower()
        for h_name, h_value in self.headers:
            if h_name.lower() == name_lower:
                return h_value
        return None

    def headers_dict(self) -> dict[str, str]:
        return {name: value for name, value in self.headers}
