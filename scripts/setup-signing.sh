#!/bin/bash
# One-time setup: create a stable self-signed code-signing certificate so
# every FluentKey rebuild signs with the same identity. This keeps macOS
# Accessibility (TCC) grants persistent across builds — they're keyed by
# the certificate, not the binary hash.
#
# Run once: ./scripts/setup-signing.sh
# After that, ./run.sh will pick up the cert automatically.

set -e

CERT_NAME="FluentKey Dev"
KEYCHAIN="$HOME/Library/Keychains/login.keychain-db"

if security find-certificate -c "$CERT_NAME" "$KEYCHAIN" >/dev/null 2>&1; then
  echo "✓ Certificate '$CERT_NAME' already exists in login keychain."
  exit 0
fi

WORK_DIR=$(mktemp -d)
trap 'rm -rf "$WORK_DIR"' EXIT

# OpenSSL config that produces a code-signing cert (EKU = codeSigning).
cat > "$WORK_DIR/cert.conf" <<EOF
[req]
distinguished_name = dn
prompt = no
x509_extensions = v3_ext

[dn]
CN = $CERT_NAME

[v3_ext]
keyUsage = critical, digitalSignature
extendedKeyUsage = critical, codeSigning
basicConstraints = critical, CA:false
EOF

openssl req -x509 -newkey rsa:2048 -nodes -days 3650 \
  -keyout "$WORK_DIR/key.pem" \
  -out "$WORK_DIR/cert.pem" \
  -config "$WORK_DIR/cert.conf" >/dev/null 2>&1

P12_PASS="fluentkey-dev"
# Use legacy PKCS#12 encoding — macOS's `security` command can't read OpenSSL 3
# defaults (AES-256). -legacy switches to the old SHA1/3DES format that the
# Security framework supports.
openssl pkcs12 -export -legacy \
  -out "$WORK_DIR/cert.p12" \
  -inkey "$WORK_DIR/key.pem" \
  -in "$WORK_DIR/cert.pem" \
  -passout pass:"$P12_PASS" 2>&1 | grep -v "deprecated" || true

# Import private key + cert into the user's login keychain. The -T flag
# whitelists /usr/bin/codesign so it can use this identity without prompts.
security import "$WORK_DIR/cert.p12" \
  -k "$KEYCHAIN" \
  -T /usr/bin/codesign \
  -P "$P12_PASS" >/dev/null

# Allow codesign to use the key without prompting for keychain unlock each time.
security set-key-partition-list \
  -S apple-tool:,apple:,codesign: \
  -s -k "" "$KEYCHAIN" >/dev/null 2>&1 || true

echo "✓ Created '$CERT_NAME' in your login keychain."
echo "  Next step: run ./run.sh to build and launch with the stable signature."
echo "  After granting Accessibility once, future rebuilds keep the grant."
