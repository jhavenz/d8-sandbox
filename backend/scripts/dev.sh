#!/usr/bin/env bash
# Daemon8 backend dev launcher.
#
# Materializes a real .env from .env.template (which holds op:// references)
# using `op inject`, then runs the normal Laravel dev process. This avoids the
# `op run` masked-env path, which breaks `php artisan serve` worker env
# inheritance. The generated .env is gitignored.

set -euo pipefail

RED='\033[0;31m'
YELLOW='\033[0;33m'
GREEN='\033[0;32m'
RESET='\033[0m'

err()  { printf "${RED}error:${RESET} %s\n" "$1" >&2; }
warn() { printf "${YELLOW}warn:${RESET} %s\n" "$1" >&2; }
ok()   { printf "${GREEN}ok:${RESET} %s\n" "$1"; }

BACKEND_DIR="$(cd "$(dirname "$0")/.." && pwd)"
TEMPLATE="$BACKEND_DIR/.env.template"
ENV_FILE="$BACKEND_DIR/.env"
CERT_PATH="/Users/jhavens/SQL/pghtech-ca-certificate.crt"

# 1. Verify `op` CLI is installed
if ! command -v op >/dev/null 2>&1; then
  err "1Password CLI ('op') is not installed."
  err "Install from https://1password.com/downloads/command-line/ then run 'op signin'."
  exit 1
fi

# 2. Verify op is signed in
if ! op account list --format=json 2>/dev/null | grep -q '"id"'; then
  err "1Password CLI is not signed in."
  err "Run 'op signin' (or 'eval \$(op signin)') and try again."
  exit 1
fi

# 3. Verify the .env.template exists
if [ ! -f "$TEMPLATE" ]; then
  err ".env.template not found at: $TEMPLATE"
  err "This file holds op:// references and should be committed to the repo."
  exit 1
fi

# 4. Verify the CA certificate exists at the expected path
if [ ! -f "$CERT_PATH" ]; then
  err "DigitalOcean Postgres CA certificate not found at: $CERT_PATH"
  err ""
  err "Download it from the DigitalOcean Postgres dashboard:"
  err "  https://cloud.digitalocean.com/databases"
  err ""
  err "Or extract from 1Password:"
  err "  op read 'op://Havy/DO-Postgres-havytech/pghtech-ca-certificate.crt' > '$CERT_PATH'"
  exit 1
fi

# 5. Materialize .env from .env.template with secrets resolved via op inject.
#    This writes plaintext secrets to disk, but .env is gitignored.
ok "Resolving secrets from 1Password into .env..."
op inject -i "$TEMPLATE" -o "$ENV_FILE" --force

ok "Prerequisites verified. Launching backend..."
cd "$BACKEND_DIR"
exec composer dev:internal "$@"
