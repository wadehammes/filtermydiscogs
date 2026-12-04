#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [ "${SKIP_PREPUSH_FETCH:-}" != "1" ]; then
  git fetch origin staging --quiet 2>/dev/null || true
fi

if [ "${PREPUSH_FULL:-}" = "1" ]; then
  echo "prep-push: PREPUSH_FULL=1 — mise run pr-prep" >&2
  mise run pr-prep
  exit 0
fi

echo "prep-push: Biome (changed vs staging) + path-aware tests" >&2
pnpm lint:check
PREP_CHANGED_WORKTREE=1 bash scripts/prep-changed.sh origin/staging --worktree