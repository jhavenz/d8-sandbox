#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIRS_JSON="$SCRIPT_DIR/../directories.json"
DRY_RUN=false
TARGET_REPO=""

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=true ;;
    --repo=*) TARGET_REPO="${arg#--repo=}" ;;
    *) echo "unknown arg: $arg" >&2; exit 1 ;;
  esac
done

for cmd in gh jq git python3; do
  if ! command -v "$cmd" &>/dev/null; then
    echo "error: $cmd is required" >&2
    exit 1
  fi
done

if [[ "$DRY_RUN" == false ]]; then
  gh auth status >/dev/null
  gh auth setup-git >/dev/null
fi

ENTRY="- [Daemon8](https://github.com/havy-tech/daemon8) - Real-time browser context streaming for AI coding agents via Chrome DevTools Protocol."
CATEGORY="Development Tools"
WORK_DIR=$(mktemp -d)
trap 'rm -rf "$WORK_DIR"' EXIT

submit_pr() {
  local repo="$1"
  local insertion_mode="$2"  # "alphabetical" or "bottom"

  local current_status
  current_status=$(jq -r --arg r "$repo" '.targets[] | select(.repo == $r) | .status' "$DIRS_JSON")
  if [[ "$current_status" != "pending" ]]; then
    echo "[$repo] status is '$current_status' — skipping"
    return 0
  fi

  echo "[$repo] forking..."
  if [[ "$DRY_RUN" == false ]]; then
    gh repo fork "$repo" --clone=false 2>/dev/null || true
  fi

  local owner
  owner=$(gh api user --jq '.login' 2>/dev/null || echo "your-username")
  local repo_name="${repo##*/}"
  local fork_url="https://github.com/$owner/$repo_name"
  local clone_dir="$WORK_DIR/$repo_name"

  echo "[$repo] cloning fork..."
  if [[ "$DRY_RUN" == false ]]; then
    git clone --depth=1 "$fork_url" "$clone_dir" 2>/dev/null
  else
    mkdir -p "$clone_dir"
    echo "# fake README for dry-run" > "$clone_dir/README.md"
    echo "## $CATEGORY" >> "$clone_dir/README.md"
    echo "- [Zzz](https://example.com) - Last entry." >> "$clone_dir/README.md"
  fi

  echo "[$repo] editing README.md (mode: $insertion_mode)..."
  set +e
  python3 - "$clone_dir/README.md" "$CATEGORY" "$ENTRY" "$insertion_mode" <<'PYEOF'
import sys, re

readme_path, category, entry, mode = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
content = open(readme_path).read()

# Match headings like "## Development Tools" or "## 💻 Development Tools"
pattern = rf'(?ms)^(##[^\n]*{re.escape(category)}[^\n]*)\n(.*?)(?=^## |\Z)'
m = re.search(pattern, content)
if not m:
    sys.exit(f"ERROR: section containing '{category}' not found in README")

header = m.group(1) + '\n'
body = m.group(2)
lines = [l for l in body.splitlines() if l.strip()]

def tool_name(line):
    match = re.match(r'- \[([^\]]+)\]', line)
    return match.group(1).lower() if match else ''

if any('https://github.com/havy-tech/daemon8' in line for line in lines):
    print('  entry already present; no README change needed')
    sys.exit(10)

new_name = tool_name(entry)

if mode == 'alphabetical':
    insert_idx = len(lines)
    for i, line in enumerate(lines):
        if tool_name(line) > new_name:
            insert_idx = i
            break
elif mode == 'bottom':
    insert_idx = len(lines)
else:
    sys.exit(f"unknown mode: {mode}")

lines.insert(insert_idx, entry)
new_body = '\n'.join(lines) + '\n'
new_content = content[:m.start()] + header + new_body + content[m.end():]
open(readme_path, 'w').write(new_content)
print(f"  inserted at index {insert_idx} of {len(lines)-1} entries")
PYEOF
  status=$?
  set -e
  if [[ "$status" -ne 0 ]]; then
    if [[ "$status" -eq 10 ]]; then
      echo "[$repo] entry already exists upstream — skipping"
      return 0
    fi
    return "$status"
  fi

  local branch="add-daemon8-$(date +%s)"
  local pr_title pr_body

  if [[ "$repo" == "punkpeye/awesome-mcp-servers" ]]; then
    pr_title="Add Daemon8 to Development Tools 🤖🤖🤖"
    pr_body="## Description

Adds [Daemon8](https://github.com/havy-tech/daemon8) to the **Development Tools** category.

Daemon8 is a native MCP server that gives AI coding agents real-time browser context via Chrome DevTools Protocol — console output, network traffic, DOM snapshots, and screenshots. Zero code changes to existing stacks.

## Checklist

- [x] Entry follows the existing format
- [x] Placed in alphabetical order within category
- [x] Description is concise and accurate
- [x] Link points to the GitHub repository"
  else
    pr_title="Add Daemon8 to Development Tools"
    pr_body="Adds [Daemon8](https://github.com/havy-tech/daemon8) to the **Development Tools** category.

Daemon8 is a native MCP server that gives AI coding agents real-time browser context via Chrome DevTools Protocol — console output, network traffic, DOM snapshots, and screenshots. Zero code changes to existing stacks."
  fi

  if [[ "$DRY_RUN" == true ]]; then
    echo ""
    echo "[dry-run] [$repo] PR title: $pr_title"
    echo "[dry-run] [$repo] PR body:"
    echo "$pr_body" | sed 's/^/  /'
    echo ""
    echo "[dry-run] [$repo] README diff:"
    diff /dev/null "$clone_dir/README.md" | head -20 || true
    return 0
  fi

  cd "$clone_dir"
  if git diff --quiet -- README.md; then
    echo "[$repo] README already contains the Daemon8 entry — nothing to submit"
    cd - >/dev/null
    return 0
  fi

  git config user.name "${owner}"
  git config user.email "${owner}@users.noreply.github.com"
  git checkout -b "$branch"
  git add README.md
  git commit -m "Add Daemon8 to $CATEGORY"
  git push origin "$branch"

  local pr_url
  pr_url=$(gh pr create \
    --repo "$repo" \
    --head "$owner:$branch" \
    --title "$pr_title" \
    --body "$pr_body" \
    --no-maintainer-edit 2>/dev/null || echo "")

  if [[ -z "$pr_url" ]]; then
    echo "[$repo] warning: PR creation may have failed — check GitHub"
    return 1
  fi

  echo "[$repo] PR opened: $pr_url"
  cd - >/dev/null

  local now
  now=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
  local tmp
  tmp=$(mktemp)
  jq --arg r "$repo" --arg url "$pr_url" --arg ts "$now" \
    '(.targets[] | select(.repo == $r)) |= . + {status: "submitted", pr_url: $url, submitted_at: $ts}' \
    "$DIRS_JSON" > "$tmp" && mv "$tmp" "$DIRS_JSON"
  echo "[$repo] updated directories.json"
}

repos_to_process=()
if [[ -n "$TARGET_REPO" ]]; then
  repos_to_process=("$TARGET_REPO")
else
  while IFS= read -r repo; do
    repos_to_process+=("$repo")
  done < <(jq -r '.targets[] | select(.type == "github-pr") | .repo' "$DIRS_JSON")
fi

for repo in "${repos_to_process[@]}"; do
  case "$repo" in
    "punkpeye/awesome-mcp-servers") submit_pr "$repo" "alphabetical" ;;
    "appcypher/awesome-mcp-servers") submit_pr "$repo" "bottom" ;;
    *) echo "warning: no insertion mode defined for $repo — skipping" ;;
  esac
done

echo ""
echo "Done. Run check-status.sh to see current state."
