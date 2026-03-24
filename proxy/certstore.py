import asyncio
import os
import tempfile


class CertStore:
    """Dynamic certificate generation and caching using openssl CLI."""

    def __init__(self, ca_cert_path: str, ca_key_path: str, cache_dir: str):
        self.ca_cert_path = os.path.abspath(ca_cert_path)
        self.ca_key_path = os.path.abspath(ca_key_path)
        self.cache_dir = os.path.abspath(cache_dir)
        self._cache: dict[str, tuple[str, str]] = {}
        self._locks: dict[str, asyncio.Lock] = {}
        self._global_lock = asyncio.Lock()
        os.makedirs(self.cache_dir, exist_ok=True)

    async def _get_lock(self, hostname: str) -> asyncio.Lock:
        async with self._global_lock:
            if hostname not in self._locks:
                self._locks[hostname] = asyncio.Lock()
            return self._locks[hostname]

    async def get_cert(self, hostname: str) -> tuple[str, str]:
        """Return (cert_path, key_path) for hostname, generating if needed."""
        if hostname in self._cache:
            return self._cache[hostname]

        cert_path = os.path.join(self.cache_dir, f'{hostname}.pem')
        key_path = os.path.join(self.cache_dir, f'{hostname}.key')

        if os.path.exists(cert_path) and os.path.exists(key_path):
            self._cache[hostname] = (cert_path, key_path)
            return cert_path, key_path

        lock = await self._get_lock(hostname)
        async with lock:
            # Double check after acquiring lock
            if hostname in self._cache:
                return self._cache[hostname]

            await self._generate_cert(hostname, cert_path, key_path)
            self._cache[hostname] = (cert_path, key_path)
            return cert_path, key_path

    async def _generate_cert(self, hostname: str, cert_path: str, key_path: str):
        """Generate a certificate for hostname signed by our CA."""
        # Generate private key
        await self._run_openssl('genrsa', '-out', key_path, '2048')

        # Create SAN extension config
        # Support IP addresses and hostnames
        san_entries = []
        if self._is_ip(hostname):
            san_entries.append(f'IP:{hostname}')
        else:
            san_entries.append(f'DNS:{hostname}')

        ext_content = (
            '[v3_ext]\n'
            'authorityKeyIdentifier=keyid,issuer\n'
            'basicConstraints=CA:FALSE\n'
            'keyUsage=digitalSignature,keyEncipherment\n'
            'extendedKeyUsage=serverAuth\n'
            f'subjectAltName={",".join(san_entries)}\n'
        )

        # Write extension file
        ext_path = os.path.join(self.cache_dir, f'{hostname}.ext')
        with open(ext_path, 'w') as f:
            f.write(ext_content)

        # Create CSR
        csr_path = os.path.join(self.cache_dir, f'{hostname}.csr')
        await self._run_openssl(
            'req', '-new',
            '-key', key_path,
            '-subj', f'/CN={hostname}',
            '-out', csr_path
        )

        # Sign with CA
        await self._run_openssl(
            'x509', '-req',
            '-in', csr_path,
            '-CA', self.ca_cert_path,
            '-CAkey', self.ca_key_path,
            '-CAcreateserial',
            '-out', cert_path,
            '-days', '365',
            '-extfile', ext_path,
            '-extensions', 'v3_ext'
        )

        # Clean up temp files
        for p in (csr_path, ext_path):
            if os.path.exists(p):
                os.remove(p)

    @staticmethod
    async def _run_openssl(*args: str):
        proc = await asyncio.create_subprocess_exec(
            'openssl', *args,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        stdout, stderr = await proc.communicate()
        if proc.returncode != 0:
            raise RuntimeError(f'openssl {args[0]} failed: {stderr.decode()}')

    @staticmethod
    def _is_ip(hostname: str) -> bool:
        import ipaddress
        try:
            ipaddress.ip_address(hostname)
            return True
        except ValueError:
            return False
