#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

BASE_REF="${1:-origin/staging}"
WORKTREE_FLAG=()
if [ "${2:-}" = "--worktree" ] || [ "${PREP_CHANGED_WORKTREE:-}" = "1" ]; then
  WORKTREE_FLAG=(--worktree)
fi

bash scripts/jest-changed.sh "$BASE_REF" "${WORKTREE_FLAG[@]}"

changed="$(bash scripts/list-changed-paths.sh "$BASE_REF" "${WORKTREE_FLAG[@]}")"
if [ -z "$changed" ]; then
  exit 0
fi

extras="$(printf '%s\n' "$changed" | node scripts/prep-changed-extra-targets.mjs)"

prisma_flag="$(printf '%s' "$extras" | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).prisma ? '1' : '0'")"
suggest_smoke="$(printf '%s' "$extras" | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).suggestSmokeE2e ? '1' : '0'")"

if [ "$prisma_flag" = "1" ]; then
  echo "prep-changed: prisma paths touched — generate + validate" >&2
  pnpm db:generate
  pnpm db:validate
fi

existing_targets=()
while IFS= read -r spec; do
  [ -z "$spec" ] && continue
  if [ -f "$ROOT/$spec" ]; then
    existing_targets+=("$spec")
  fi
done <<EOF
$(printf '%s' "$extras" | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).jest.join('\n')")
EOF

if [ "${#existing_targets[@]}" -gt 0 ]; then
  echo "prep-changed: running path-aware specs: ${existing_targets[*]}" >&2
  pnpm test:scripts
  NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=4096}" \
    pnpm exec jest --passWithNoTests --maxWorkers=50% "${existing_targets[@]}"
fi

if [ "$suggest_smoke" = "1" ]; then
  echo "prep-changed: e2e-related files changed — consider PREPUSH_SMOKE=1 or mise run ci-smoke" >&2
fi

if [ "${PREPUSH_SMOKE:-}" = "1" ] && [ "$suggest_smoke" = "1" ]; then
  echo "prep-changed: PREPUSH_SMOKE=1 — running smoke e2e" >&2
  pnpm test:e2e:smoke
fi