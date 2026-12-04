#!/usr/bin/env bash
# Print paths changed vs base ref (and optionally the worktree).
# Usage: bash scripts/list-changed-paths.sh [base-ref] [--worktree]
# Default base: origin/staging

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

BASE_REF="${1:-origin/staging}"
INCLUDE_WORKTREE=0

if [ "${2:-}" = "--worktree" ]; then
  INCLUDE_WORKTREE=1
fi

if [ "${LIST_CHANGED_INCLUDE_WORKTREE:-}" = "1" ]; then
  INCLUDE_WORKTREE=1
fi

if ! git rev-parse --verify "${BASE_REF}^{commit}" >/dev/null 2>&1; then
  echo "list-changed-paths: base ref '${BASE_REF}' not found (fetch remotes first)." >&2
  exit 1
fi

changed="$(git diff --name-only "${BASE_REF}"...HEAD 2>/dev/null || true)"

if [ "$INCLUDE_WORKTREE" = "1" ]; then
  worktree_changed="$(
    {
      git diff --name-only HEAD 2>/dev/null || true
      git diff --name-only --cached HEAD 2>/dev/null || true
    } | grep -v '^$' || true
  )"
  if [ -n "$worktree_changed" ]; then
    changed="$(printf '%s\n%s' "$changed" "$worktree_changed" | grep -v '^$' | sort -u || true)"
  fi
fi

printf '%s\n' "$changed" | grep -v '^$' || true