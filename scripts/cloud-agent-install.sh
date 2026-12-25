#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "cloud-agent-install: pnpm install …" >&2
pnpm install

echo "cloud-agent-install: contract emit …" >&2
pnpm contract:emit

if [ "${CLOUD_AGENT_SKIP_PLAYWRIGHT:-}" = "1" ]; then
  echo "cloud-agent-install: CLOUD_AGENT_SKIP_PLAYWRIGHT=1 — skipping Chromium." >&2
  exit 0
fi

echo "cloud-agent-install: Playwright Chromium …" >&2
PLAYWRIGHT_CI_INSTALL_DEPS="${PLAYWRIGHT_CI_INSTALL_DEPS:-1}" \
  bash "${ROOT}/scripts/install-playwright-chromium-ci.sh"