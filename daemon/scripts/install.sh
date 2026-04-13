#!/bin/sh
# daemon8 installer
# Usage: curl -fsSL https://daemon8.ai/install.sh | sh
# Or:    sh install.sh --license-key k_xxxxx
set -e

LICENSE_KEY=""
while [ "$#" -gt 0 ]; do
    case "$1" in
        --license-key) LICENSE_KEY="$2"; shift 2 ;;
        *) echo "Unknown option: $1"; exit 1 ;;
    esac
done

OS=$(uname -s)
ARCH=$(uname -m)
if [ "$OS" != "Darwin" ]; then
    echo "daemon8 is currently macOS-only."
    exit 1
fi

LATEST=$(curl -fsSL https://api.github.com/repos/havytech/daemon8/releases/latest | grep '"tag_name"' | sed 's/.*"v\([^"]*\)".*/\1/')
if [ -z "$LATEST" ]; then
    echo "Failed to determine latest release version."
    exit 1
fi

BINARY_URL="https://github.com/havytech/daemon8/releases/download/v${LATEST}/daemon8-aarch64-apple-darwin"
if [ "$ARCH" = "x86_64" ]; then
    BINARY_URL="https://github.com/havytech/daemon8/releases/download/v${LATEST}/daemon8-x86_64-apple-darwin"
fi

INSTALL_DIR="/usr/local/bin"
echo "Installing daemon8 v${LATEST} to ${INSTALL_DIR}..."
curl -fsSL "$BINARY_URL" -o /tmp/daemon8
chmod +x /tmp/daemon8
sudo mv /tmp/daemon8 "${INSTALL_DIR}/daemon8"
sudo codesign --force --sign - "${INSTALL_DIR}/daemon8"

echo "Running daemon8 setup..."
if [ -n "$LICENSE_KEY" ]; then
    daemon8 setup --license-key "$LICENSE_KEY"
else
    daemon8 setup
fi
