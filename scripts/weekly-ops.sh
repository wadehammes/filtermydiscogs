#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "=== weekly-ops $(date -u +%Y-%m-%dT%H:%MZ) ==="

bash scripts/ops-health-check.sh || ops_rc=$?
ops_rc="${ops_rc:-0}"

echo ""
echo "=== open staging PRs ==="
bash scripts/pr-hygiene.sh --brief || pr_rc=$?
pr_rc="${pr_rc:-0}"

echo ""
echo "=== optional ==="
echo "  Cursor: weekly-ops-health.md, morning brief, sentry-feedback-digest (see docs/handbook/agent-workflow.md)"
echo "  Full gates: mise run ci   |   smoke e2e: mise run ci-smoke"

if [ "$ops_rc" -ne 0 ]; then
  exit "$ops_rc"
fi
exit "$pr_rc"