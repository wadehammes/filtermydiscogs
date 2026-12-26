#!/usr/bin/env bash
set -euo pipefail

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

  Always: pr-prep (mise run pr-prep when mise is installed, else pnpm steps)
  --e2e:   pnpm test:e2e when Chromium is installed (§9 PR-ready bar)
  Env:     VERIFY_PR_READY_E2E=1 same as --e2e

Smoke / pr-prep alone do not satisfy §9. Automations without Playwright must
subscribe_github_ci and document full-e2e deferral per agent-workflow.md.
EOF
      exit 0
      ;;
    *)
      echo "verify-agent-pr-ready: unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

if [ "${VERIFY_PR_READY_E2E:-}" = "1" ] || [ "${VERIFY_SECTION9:-}" = "1" ]; then
  RUN_E2E=1
fi

run_pr_prep() {
  if command -v mise >/dev/null 2>&1 && [ -f "${ROOT}/mise.toml" ]; then
    echo "verify-agent-pr-ready: mise run pr-prep …" >&2
    mise run pr-prep
    return
  fi
  echo "verify-agent-pr-ready: pnpm pr-prep steps (mise not installed) …" >&2
  pnpm lint:all
  pnpm handbook:check
  pnpm test:changed
  pnpm fallow:audit
}

run_pr_prep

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