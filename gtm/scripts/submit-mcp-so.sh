#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIRS_JSON="$SCRIPT_DIR/../directories.json"
DRY_RUN=false

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=true ;;
    *) echo "unknown arg: $arg" >&2; exit 1 ;;
  esac
done

if ! command -v gh &>/dev/null; then
  echo "error: gh CLI is required" >&2
  exit 1
fi
if ! command -v jq &>/dev/null; then
  echo "error: jq is required" >&2
  exit 1
fi

status=$(jq -r '.targets[] | select(.name == "mcp.so") | .status' "$DIRS_JSON")
if [[ "$status" != "pending" ]]; then
  echo "mcp.so status is '$status' — skipping (already submitted or live)"
  exit 0
fi

COMMENT_BODY="**Daemon8** — Real-time browser context streaming for AI coding agents via Chrome DevTools Protocol. Zero code changes to your existing stack.

https://github.com/havy-tech/daemon8"

if [[ "$DRY_RUN" == true ]]; then
  echo "[dry-run] would POST to chatmcp/mcp-directory issue #1:"
  echo ""
  echo "$COMMENT_BODY"
  exit 0
fi

echo "Posting comment to chatmcp/mcp-directory#1..."
response=$(gh api repos/chatmcp/mcp-directory/issues/1/comments \
  -f body="$COMMENT_BODY" \
  --jq '.html_url')

echo "Comment posted: $response"

# Update directories.json
now=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
tmp=$(mktemp)
jq --arg url "$response" --arg ts "$now" \
  '(.targets[] | select(.name == "mcp.so")) |= . + {status: "submitted", comment_url: $url, submitted_at: $ts}' \
  "$DIRS_JSON" > "$tmp" && mv "$tmp" "$DIRS_JSON"

echo "Updated directories.json"
