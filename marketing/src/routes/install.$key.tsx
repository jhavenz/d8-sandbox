import { createFileRoute } from '@tanstack/react-router'
import { supabase } from '#/lib/supabase'

const INSTALL_SCRIPT = `#!/usr/bin/env bash
set -euo pipefail

# Daemon8 installer
# Generated for license key: __LICENSE_KEY__

BASE_URL="\${DAEMON8_RELEASE_URL:-https://daemon8.ai/releases/latest}"
LICENSE_KEY="__LICENSE_KEY__"
INSTALL_DIR="\${DAEMON8_INSTALL_DIR:-}"

detect_target() {
  local os arch
  os="$(uname -s)"
  arch="$(uname -m)"
  case "$os" in
    Darwin) os="apple-darwin" ;;
    Linux)  os="unknown-linux-gnu" ;;
    *)      echo "Unsupported OS: $os"; exit 1 ;;
  esac
  case "$arch" in
    x86_64|amd64) arch="x86_64" ;;
    arm64|aarch64) arch="aarch64" ;;
    *)            echo "Unsupported arch: $arch"; exit 1 ;;
  esac
  echo "\${arch}-\${os}"
}

TARGET="$(detect_target)"
ARCHIVE="daemon8-\${TARGET}.tar.gz"

if [ -z "$INSTALL_DIR" ]; then
  if [ -d "$HOME/.cargo/bin" ]; then
    INSTALL_DIR="$HOME/.cargo/bin"
  elif [ -d "$HOME/.local/bin" ]; then
    INSTALL_DIR="$HOME/.local/bin"
  else
    INSTALL_DIR="/usr/local/bin"
  fi
fi

echo "Installing Daemon8..."
echo "  Platform: $TARGET"
echo "  To:       \${INSTALL_DIR}/daemon8"

TMPDIR="$(mktemp -d)"
trap 'rm -rf "$TMPDIR"' EXIT

curl -fsSL "$BASE_URL/$ARCHIVE" | tar xz -C "$TMPDIR"

if [ ! -f "$TMPDIR/daemon8" ]; then
  echo "Error: binary not found in archive"
  exit 1
fi

mkdir -p "$INSTALL_DIR"
mv "$TMPDIR/daemon8" "$INSTALL_DIR/daemon8"
chmod +x "$INSTALL_DIR/daemon8"

echo "  Installed: \${INSTALL_DIR}/daemon8"

CONFIG_DIR="\${XDG_CONFIG_HOME:-$HOME/.config}/daemon8"
CONFIG_FILE="$CONFIG_DIR/config.toml"

if [ ! -f "$CONFIG_FILE" ]; then
  mkdir -p "$CONFIG_DIR"
  cat > "$CONFIG_FILE" << TOML
[licensing]
key = "$LICENSE_KEY"
TOML
  echo "  Config:    $CONFIG_FILE"
fi

echo ""
echo "Daemon8 installed successfully."
echo ""
echo "  daemon8 serve     Start the daemon"
echo "  daemon8 install   Install as system service"
echo "  daemon8 status    Check daemon health"
`

export const Route = createFileRoute('/install/$key')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { key } = params
        if (!key || !key.startsWith('k_') || key.length > 30) {
          return new Response('invalid key', { status: 400, headers: { 'Content-Type': 'text/plain' } })
        }

        const { data: license } = await supabase
          .from('daemon8_licenses')
          .select('id')
          .eq('id', key)
          .single()

        if (!license) {
          return new Response('unknown license key', { status: 404, headers: { 'Content-Type': 'text/plain' } })
        }

        const script = INSTALL_SCRIPT.replace(/__LICENSE_KEY__/g, key)
        return new Response(script, {
          status: 200,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
      },
    },
  },
})
