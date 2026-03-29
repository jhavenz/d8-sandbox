#!/bin/sh
set -e

# DaemonAI installer
# Usage: curl -fsSL https://havy.tech/install/<KEY> | sh
#
# When served from havy.tech, LICENSE_KEY is injected per-user.
# For manual installs, set DAEMONAI_LICENSE_KEY before running.

BASE_URL="${DAEMONAI_RELEASE_URL:-https://havy.tech/daemonai/releases/latest}"
LICENSE_KEY="${DAEMONAI_LICENSE_KEY:-__LICENSE_KEY__}"
INSTALL_DIR="${DAEMONAI_INSTALL_DIR:-}"

detect_platform() {
    OS="$(uname -s)"
    ARCH="$(uname -m)"

    case "$OS" in
        Darwin) OS="apple-darwin" ;;
        Linux)  OS="unknown-linux-gnu" ;;
        *)      echo "Unsupported OS: $OS"; exit 1 ;;
    esac

    case "$ARCH" in
        x86_64|amd64)  ARCH="x86_64" ;;
        arm64|aarch64) ARCH="aarch64" ;;
        *)             echo "Unsupported architecture: $ARCH"; exit 1 ;;
    esac

    TARGET="${ARCH}-${OS}"
}

detect_install_dir() {
    if [ -n "$INSTALL_DIR" ]; then
        return
    fi

    if [ -w /usr/local/bin ]; then
        INSTALL_DIR="/usr/local/bin"
    elif [ -d "$HOME/.local/bin" ]; then
        INSTALL_DIR="$HOME/.local/bin"
    else
        mkdir -p "$HOME/.local/bin"
        INSTALL_DIR="$HOME/.local/bin"
    fi
}

main() {
    detect_platform
    detect_install_dir

    ARCHIVE="daemonai-${TARGET}.tar.gz"
    URL="${BASE_URL}/${ARCHIVE}"

    echo "Installing DaemonAI..."
    echo "  Platform: ${TARGET}"
    echo "  From:     ${URL}"
    echo "  To:       ${INSTALL_DIR}/daemonai"

    TMPDIR="$(mktemp -d)"
    trap 'rm -rf "$TMPDIR"' EXIT

    if command -v curl >/dev/null 2>&1; then
        curl -fsSL "$URL" -o "$TMPDIR/$ARCHIVE"
    elif command -v wget >/dev/null 2>&1; then
        wget -q "$URL" -O "$TMPDIR/$ARCHIVE"
    else
        echo "Error: curl or wget required"
        exit 1
    fi

    tar xzf "$TMPDIR/$ARCHIVE" -C "$TMPDIR"

    if [ ! -f "$TMPDIR/daemonai" ]; then
        echo "Error: binary not found in archive"
        exit 1
    fi

    chmod +x "$TMPDIR/daemonai"
    mv "$TMPDIR/daemonai" "$INSTALL_DIR/daemonai"
    echo "  Installed: ${INSTALL_DIR}/daemonai"

    # Write license key if provided
    if [ "$LICENSE_KEY" != "__LICENSE_KEY__" ] && [ -n "$LICENSE_KEY" ]; then
        CONFIG_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/daemonai"
        mkdir -p "$CONFIG_DIR"
        CONFIG_FILE="$CONFIG_DIR/config.toml"

        if [ -f "$CONFIG_FILE" ]; then
            if ! grep -q '^\[licensing\]' "$CONFIG_FILE"; then
                printf '\n[licensing]\nkey = "%s"\n' "$LICENSE_KEY" >> "$CONFIG_FILE"
            fi
        else
            printf '[licensing]\nkey = "%s"\n' "$LICENSE_KEY" > "$CONFIG_FILE"
        fi
        echo "  License:   written to $CONFIG_FILE"
    fi

    # Verify
    if "$INSTALL_DIR/daemonai" --help >/dev/null 2>&1; then
        echo ""
        echo "DaemonAI installed successfully."
        echo ""
        echo "  Start daemon:     daemonai serve"
        echo "  Install service:  daemonai install"
        echo "  Check status:     daemonai status"
    else
        echo ""
        echo "Binary installed but verification failed."
        echo "Check that ${INSTALL_DIR} is in your PATH."
    fi
}

main
