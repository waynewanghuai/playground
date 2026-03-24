import asyncio
from .config import parse_args
from .server import run_proxy

def main():
    config = parse_args()
    try:
        asyncio.run(run_proxy(config))
    except KeyboardInterrupt:
        print('\nProxy stopped.')

if __name__ == '__main__':
    main()
