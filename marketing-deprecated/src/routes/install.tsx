import { createFileRoute } from '@tanstack/react-router'

// Free keyless installer route — mirrors install.$key.tsx but without a license key.
// Serves the bash script at GET /install for:
//   curl -fsSL https://daemon8.ai/install | sh
// No key validation. Script downloads and installs the binary without --license-key.
// Browser navigation (non-curl) redirects to /start.

const INSTALL_SCRIPT = `#!/usr/bin/env bash
set -euo pipefail

# Daemon8 installer — Free tier (no license key required)

GREEN="\\033[0;32m"
BLUE="\\033[0;34m"
DIM="\\033[2m"
RESET="\\033[0m"

step() { printf "\\n\${BLUE}[%s/%s]\${RESET} %s\\n" "$1" "$2" "$3"; }
ok()   { printf "  \${GREEN}+\${RESET} %s\\n" "$1"; }
dim()  { printf "  \${DIM}%s\${RESET}\\n" "$1"; }

TOTAL_STEPS=2
BASE_URL="\${DAEMON8_RELEASE_URL:-https://daemon8.ai/releases/latest}"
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

if [ -f "$TMPDIR/LICENSE" ]; then
  cp "$TMPDIR/LICENSE" "$INSTALL_DIR/LICENSE"
fi

ok "Installed to \${INSTALL_DIR}/daemon8"

# ── Step 2: Serve ─────────────────────────────────────────────────

step 2 $TOTAL_STEPS "Start daemon"

echo ""
"\${INSTALL_DIR}/daemon8" serve &
disown

echo ""
ok "Daemon running. Connect your agent:"
dim "claude mcp add daemon8 --transport http http://localhost:9077/mcp"
echo ""
dim "Upgrade to Pro for browser CDP and device observation: https://daemon8.ai/login"
`

export const Route = createFileRoute('/install')({
  component: () => {
    if (typeof window !== 'undefined') {
      window.location.href = '/start'
    }
    return null
  },
  server: {
    handlers: {
      GET: async () => {
        return new Response(INSTALL_SCRIPT, {
          status: 200,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
      },
    },
  },
})
