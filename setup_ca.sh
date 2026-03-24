#!/bin/bash
set -e

echo "Generating CA private key..."
openssl genrsa -out ca.key 4096

echo "Generating CA certificate..."
openssl req -new -x509 -days 3650 -key ca.key -out ca.pem \
    -subj "/CN=MITM Proxy CA/O=Proxy/C=CN"

echo ""
echo "CA certificate generated:"
echo "  Certificate: ca.pem"
echo "  Private key: ca.key"
echo ""
echo "Next steps:"
echo "  macOS:   sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain ca.pem"
echo "  Linux:   sudo cp ca.pem /usr/local/share/ca-certificates/mitm-proxy-ca.crt && sudo update-ca-certificates"
echo "  Windows: certutil -addstore -f \"ROOT\" ca.pem"
echo "  Firefox: Settings -> Privacy -> View Certificates -> Import ca.pem"
