// Install script handler — invoked by server-entry.js before the TanStack Start handler.
// Serves the bash (Unix) and PowerShell (Windows) install scripts as text/plain responses.
// The scripts live here (not in the route files) because TanStack Start's server.handlers
// API is not implemented in this build pipeline.

const BASH_SCRIPT = `#!/usr/bin/env bash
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

const POWERSHELL_SCRIPT = `$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$LicenseKey  = "__LICENSE_KEY__"
$BaseUrl     = if ($env:DAEMON8_RELEASE_URL) { $env:DAEMON8_RELEASE_URL } else { "https://daemon8.ai/releases/latest" }
$InstallDir  = if ($env:DAEMON8_INSTALL_DIR) { $env:DAEMON8_INSTALL_DIR } else { "$env:LOCALAPPDATA\\Programs\\daemon8" }

Write-Host "[1/3] Downloading daemon8..."
$Tmp = Join-Path ([System.IO.Path]::GetTempPath()) "daemon8-install-$([System.IO.Path]::GetRandomFileName())"
New-Item -ItemType Directory -Force -Path $Tmp | Out-Null
$Archive = Join-Path $Tmp "daemon8.zip"
Invoke-WebRequest -Uri "$BaseUrl/daemon8-x86_64-pc-windows-msvc.zip" -OutFile $Archive
Expand-Archive -Path $Archive -DestinationPath $Tmp -Force

Write-Host "[2/3] Installing to $InstallDir..."
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
Copy-Item (Join-Path $Tmp "daemon8.exe") (Join-Path $InstallDir "daemon8.exe") -Force
$LicenseSrc = Join-Path $Tmp "LICENSE"
if (Test-Path $LicenseSrc) { Copy-Item $LicenseSrc (Join-Path $InstallDir "LICENSE") -Force }

$CurrentPath = [Environment]::GetEnvironmentVariable("PATH", "User")
if ($CurrentPath -notlike "*$InstallDir*") {
    [Environment]::SetEnvironmentVariable("PATH", "$CurrentPath;$InstallDir", "User")
    $env:PATH += ";$InstallDir"
}
Remove-Item -Recurse -Force $Tmp

Write-Host "[3/3] Running setup..."
& (Join-Path $InstallDir "daemon8.exe") setup --license-key $LicenseKey
`

function isValidKey(key) {
  return (
    key &&
    (key.startsWith('k_') || key.startsWith('f_')) &&
    key.length >= 26 &&
    key.length <= 34
  )
}

/**
 * Try to handle an install route request. Returns a Response if matched, null otherwise.
 * @param {string} pathname - The URL pathname
 * @returns {Response|null}
 */
export function tryHandleInstall(pathname) {
  // /install/<key>  → bash script
  const bashMatch = pathname.match(/^\/install\/([^/]+)$/)
  if (bashMatch) {
    const key = bashMatch[1]
    if (!isValidKey(key)) {
      return new Response('invalid key', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
    }
    const script = BASH_SCRIPT.replaceAll('__LICENSE_KEY__', key)
    return new Response(script, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }

  // /install-win/<key>  → PowerShell script
  const winMatch = pathname.match(/^\/install-win\/([^/]+)$/)
  if (winMatch) {
    const key = winMatch[1]
    if (!isValidKey(key)) {
      return new Response('invalid key', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
    }
    const script = POWERSHELL_SCRIPT.replaceAll('__LICENSE_KEY__', key)
    return new Response(script, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }

  return null
}
