import json
import logging
import os
import time
import uuid
from logging.handlers import RotatingFileHandler


class ProxyLogger:
    def __init__(self, log_file: str = './proxy.log', body_preview_size: int = 512):
        self.body_preview_size = body_preview_size
        self.logger = logging.getLogger('proxy')
        self.logger.setLevel(logging.DEBUG)

        # Console handler with colored output
        console = logging.StreamHandler()
        console.setLevel(logging.INFO)
        console.setFormatter(ConsoleFormatter())
        self.logger.addHandler(console)

        # File handler with JSON lines
        os.makedirs(os.path.dirname(log_file) if os.path.dirname(log_file) else '.', exist_ok=True)
        file_handler = RotatingFileHandler(log_file, maxBytes=50*1024*1024, backupCount=5)
        file_handler.setLevel(logging.DEBUG)
        file_handler.setFormatter(logging.Formatter('%(message)s'))
        self.logger.addHandler(file_handler)

    def log_request(self, request_id: str, method: str, url: str, headers: dict,
                    body: bytes, client_addr: str):
        body_preview = body[:self.body_preview_size].decode('utf-8', errors='replace') if body else ''
        record = {
            'id': request_id,
            'type': 'request',
            'timestamp': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
            'client': client_addr,
            'method': method,
            'url': url,
            'headers': headers,
            'body_preview': body_preview,
            'body_size': len(body),
        }
        self.logger.info(f'\033[36m→ {method} {url}\033[0m [{client_addr}]')
        self.logger.debug(json.dumps(record, ensure_ascii=False))

    def log_response(self, request_id: str, status_code: int, headers: dict,
                     body: bytes, duration_ms: float):
        body_preview = body[:self.body_preview_size].decode('utf-8', errors='replace') if body else ''
        record = {
            'id': request_id,
            'type': 'response',
            'timestamp': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
            'status_code': status_code,
            'headers': headers,
            'body_preview': body_preview,
            'body_size': len(body),
            'duration_ms': round(duration_ms, 2),
        }
        color = '\033[32m' if status_code < 400 else '\033[31m'
        self.logger.info(f'{color}← {status_code}\033[0m ({duration_ms:.0f}ms, {len(body)} bytes)')
        self.logger.debug(json.dumps(record, ensure_ascii=False))

    def log_error(self, msg: str, **kwargs):
        self.logger.error(f'\033[31m✗ {msg}\033[0m')

    def log_info(self, msg: str):
        self.logger.info(msg)

    @staticmethod
    def new_id() -> str:
        return uuid.uuid4().hex[:8]


class ConsoleFormatter(logging.Formatter):
    def format(self, record):
        return record.getMessage()
