import { createFileRoute } from '@tanstack/react-router'
import * as api from '#/lib/api'

const INSTALL_SCRIPT = `#!/usr/bin/env bash
set -euo pipefail

# Daemon8 installer
# License key: __LICENSE_KEY__

GREEN="\\033[0;32m"
BLUE="\\033[0;34m"
DIM="\\033[2m"
RESET="\\033[0m"

step() { printf "\\n\${BLUE}[%s/%s]\${RESET} %s\\n" "$1" "$2" "$3"; }
ok()   { printf "  \${GREEN}+\${RESET} %s\\n" "$1"; }
dim()  { printf "  \${DIM}%s\${RESET}\\n" "$1"; }

TOTAL_STEPS=3
BASE_URL="\${DAEMON8_RELEASE_URL:-https://daemon8.ai/releases/latest}"
LICENSE_KEY="__LICENSE_KEY__"
INSTALL_DIR="\${DAEMON8_INSTALL_DIR:-}"

# ── Step 1: Download ──────────────────────────────────────────────

step 1 $TOTAL_STEPS "Download and install binary"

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

dim "Platform: $TARGET"
dim "Target:   \${INSTALL_DIR}/daemon8"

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
ok "Installed to \${INSTALL_DIR}/daemon8"

# ── Step 2: Configure ─────────────────────────────────────────────

step 2 $TOTAL_STEPS "Write license key"

CONFIG_DIR="\${XDG_CONFIG_HOME:-$HOME/.config}/daemon8"
CONFIG_FILE="$CONFIG_DIR/config.toml"

if [ -f "$CONFIG_FILE" ]; then
  dim "Config already exists at $CONFIG_FILE"
  if grep -q "key" "$CONFIG_FILE" 2>/dev/null; then
    ok "License key already configured"
  else
    echo "[licensing]" >> "$CONFIG_FILE"
    echo "key = \\"$LICENSE_KEY\\"" >> "$CONFIG_FILE"
    ok "License key added to $CONFIG_FILE"
  fi
else
  mkdir -p "$CONFIG_DIR"
  cat > "$CONFIG_FILE" << TOML
[licensing]
key = "$LICENSE_KEY"
TOML
  ok "Config written to $CONFIG_FILE"
fi

# ── Step 3: Setup ─────────────────────────────────────────────────

step 3 $TOTAL_STEPS "Run setup"

# Hand off to the daemon's interactive setup wizard if available.
# The setup command handles: service install, permissions, MCP config, health check.
if "\${INSTALL_DIR}/daemon8" help 2>&1 | grep -q "setup"; then
  echo ""
  "\${INSTALL_DIR}/daemon8" setup
else
  # Fallback for binaries that don't have the setup command yet
  ok "Binary installed. Run these commands to finish:"
  echo ""
  echo "  daemon8 install   Register as system service (starts on login)"
  echo "  daemon8 status    Verify the daemon is running"
  echo ""
  dim "Add to your AI agent (Claude Code):"
  echo "  claude mcp add daemon8 --transport http http://localhost:9077/mcp"
  echo ""
  dim "Documentation: https://daemon8.ai/docs"
fi
`

export const Route = createFileRoute('/install/$key')({
  component: () => {
    if (typeof window !== 'undefined') {
      window.location.href = '/dashboard'
    }
    return null
  },
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { key } = params
        if (!key || !key.startsWith('k_') || key.length > 30) {
          return new Response('invalid key', { status: 400, headers: { 'Content-Type': 'text/plain' } })
        }

        const license = await api.getLicenseByKey(key)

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
