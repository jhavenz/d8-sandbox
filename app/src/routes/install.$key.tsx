import { createFileRoute } from '@tanstack/react-router'
import { seo } from '#/lib/seo'

const INSTALL_SCRIPT = `#!/usr/bin/env bash
set -euo pipefail

# Daemon8 installer
# Install token: __LICENSE_KEY__

GREEN="\\033[0;32m"
BLUE="\\033[0;34m"
DIM="\\033[2m"
RESET="\\033[0m"

step() { printf "\\n\${BLUE}[%s/%s]\${RESET} %s\\n" "$1" "$2" "$3"; }
ok()   { printf "  \${GREEN}+\${RESET} %s\\n" "$1"; }
dim()  { printf "  \${DIM}%s\${RESET}\\n" "$1"; }

TOTAL_STEPS=2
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

# macOS: launchd refuses to run unsigned binaries downloaded from the internet
if [ "$(uname -s)" = "Darwin" ]; then
  codesign --force --sign - "\${INSTALL_DIR}/daemon8" 2>/dev/null || true
fi

# Install the LICENSE file next to the binary so the setup wizard can find it.
if [ -f "$TMPDIR/LICENSE" ]; then
  cp "$TMPDIR/LICENSE" "$INSTALL_DIR/LICENSE"
fi

ok "Installed to \${INSTALL_DIR}/daemon8"

# ── Step 2: Setup ─────────────────────────────────────────────────

step 2 $TOTAL_STEPS "Run setup"

# Hand off to the daemon's interactive setup wizard.
# The daemon owns all config writing -- the install token is passed directly
# so setup can write the right account-backed config for this machine.
echo ""
"\${INSTALL_DIR}/daemon8" setup --license-key "$LICENSE_KEY"
`

export const Route = createFileRoute('/install/$key')({
  head: () => seo({
    title: 'Install Daemon8',
    description: 'Install the Daemon8 binary and continue setup for your account.',
    path: '/install',
  }),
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
        const validPrefix = key.startsWith('k_') || key.startsWith('f_')
        if (!key || !validPrefix || key.length < 26 || key.length > 34) {
          return new Response('invalid key', { status: 400, headers: { 'Content-Type': 'text/plain' } })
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
