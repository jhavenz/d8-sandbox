#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIRS_JSON="$SCRIPT_DIR/../directories.json"

if ! command -v jq &>/dev/null; then
  echo "error: jq is required" >&2
  exit 1
fi

# Column widths
W_STATUS=11
W_TYPE=16
W_NAME=36

printf "%-${W_STATUS}s %-${W_TYPE}s %-${W_NAME}s %s\n" "STATUS" "TYPE" "NAME" "DETAIL"
printf "%s\n" "$(printf '─%.0s' {1..80})"

jq -r '.targets[] | [.status, .type, .name, (.pr_url // .comment_url // "")] | @tsv' "$DIRS_JSON" | \
while IFS=$'\t' read -r status type name detail; do
  printf "%-${W_STATUS}s %-${W_TYPE}s %-${W_NAME}s %s\n" "$status" "$type" "$name" "$detail"
done

echo ""

# Summary counts
total=$(jq '.targets | length' "$DIRS_JSON")
pending=$(jq '[.targets[] | select(.status == "pending")] | length' "$DIRS_JSON")
submitted=$(jq '[.targets[] | select(.status == "submitted")] | length' "$DIRS_JSON")
live=$(jq '[.targets[] | select(.status == "live")] | length' "$DIRS_JSON")

echo "Total: $total  |  Pending: $pending  |  Submitted: $submitted  |  Live: $live"
