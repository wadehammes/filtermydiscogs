#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

usage() {
  echo "Usage: bash scripts/worktree-new.sh <short-name> [branch-name]"
  echo "Creates ../filtermydiscogs-<short-name> from origin/staging (new branch if needed)."
  exit 2
}

if [ $# -lt 1 ]; then
  usage
fi

SHORT="$1"
BRANCH="${2:-$SHORT}"
PARENT="$(cd "$ROOT/.." && pwd)"
TARGET="${PARENT}/filtermydiscogs-${SHORT}"

git -C "$ROOT" fetch origin staging --quiet 2>/dev/null || true

if [ -d "$TARGET" ]; then
  echo "worktree-new: ${TARGET} already exists" >&2
  exit 1
fi

if git -C "$ROOT" show-ref --verify --quiet "refs/heads/${BRANCH}"; then
  git -C "$ROOT" worktree add "$TARGET" "$BRANCH"
else
  git -C "$ROOT" worktree add -b "$BRANCH" "$TARGET" origin/staging
fi

if [ -f "$ROOT/.env.local" ] && [ ! -f "$TARGET/.env.local" ]; then
  cp "$ROOT/.env.local" "$TARGET/.env.local"
  echo "worktree-new: copied .env.local" >&2
fi

echo "worktree-new: ${TARGET} (branch ${BRANCH})" >&2
echo "  cd ${TARGET} && mise bootstrap && st view --json" >&2