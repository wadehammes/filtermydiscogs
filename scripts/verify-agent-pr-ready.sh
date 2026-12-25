#!/usr/bin/env bash
set -euo pipefail

# PR-ready verification for interactive agents and automations with Playwright.
# Runs mise pr-prep always; optional full §9 e2e (--e2e or VERIFY_PR_READY_E2E=1).
# See docs/handbook/agent-workflow.md → Verification loops.

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

RUN_E2E=0
for arg in "$@"; do
  case "$arg" in
    --e2e | --section9)
      RUN_E2E=1
      ;;
    -h | --help)
      cat <<'EOF'
Usage: bash scripts/verify-agent-pr-ready.sh [--e2e]

  Always: mise run pr-prep (lint:all, handbook:check, test:changed, fallow:audit)
  --e2e:   pnpm test:e2e when Chromium is installed (§9 PR-ready bar)
  Env:     VERIFY_PR_READY_E2E=1 same as --e2e

Smoke / pr-prep alone do not satisfy §9. Automations without Playwright must
subscribe_github_ci and document full-e2e deferral per agent-workflow.md.
EOF
      exit 0
      ;;
  esac
done

if [ "${VERIFY_PR_READY_E2E:-}" = "1" ] || [ "${VERIFY_SECTION9:-}" = "1" ]; then
  RUN_E2E=1
fi

echo "verify-agent-pr-ready: running mise run pr-prep …" >&2
mise run pr-prep

if [ "$RUN_E2E" -ne 1 ]; then
  echo "verify-agent-pr-ready: pr-prep passed (§9 e2e skipped — pass --e2e when PR-ready on substantive src/)." >&2
  exit 0
fi

if node "${ROOT}/scripts/ensure-playwright-chromium.mjs" check; then
  echo "verify-agent-pr-ready: running pnpm test:e2e (§9) …" >&2
  pnpm test:e2e
  echo "verify-agent-pr-ready: pr-prep + §9 e2e passed." >&2
  exit 0
fi

cat >&2 <<'EOF'
verify-agent-pr-ready: Playwright Chromium is not installed — cannot run §9 e2e here.

Install with pnpm test:e2e:install, or run mise run ci-full when the tree allows.
Scheduled automations: subscribe_github_ci after push and document full-e2e deferral
in the run summary (smoke green ≠ §9).
EOF
exit 2