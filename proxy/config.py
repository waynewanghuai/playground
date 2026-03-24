import argparse
from dataclasses import dataclass

@dataclass
class Config:
    listen_host: str = '0.0.0.0'
    listen_port: int = 8080
    ca_cert_path: str = 'ca.pem'
    ca_key_path: str = 'ca.key'
    cert_cache_dir: str = './certs'
    log_file: str = './proxy.log'
    buffer_size: int = 65536
    body_preview_size: int = 512

def parse_args() -> Config:
    parser = argparse.ArgumentParser(description='HTTPS MITM Proxy Server')
    parser.add_argument('--host', default='0.0.0.0', help='Listen host')
    parser.add_argument('--port', type=int, default=8080, help='Listen port')
    parser.add_argument('--ca-cert', required=True, help='CA certificate path')
    parser.add_argument('--ca-key', required=True, help='CA key path')
    parser.add_argument('--cert-cache', default='./certs', help='Certificate cache dir')
    parser.add_argument('--log-file', default='./proxy.log', help='Log file path')
    args = parser.parse_args()
    return Config(
        listen_host=args.host,
        listen_port=args.port,
        ca_cert_path=args.ca_cert,
        ca_key_path=args.ca_key,
        cert_cache_dir=args.cert_cache,
        log_file=args.log_file,
    )
