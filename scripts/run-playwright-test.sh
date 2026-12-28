#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

E2E_PORT=6767
# Keep in sync with LOGIN_DEMO_PUBLIC_CRATE_* in publicCrate.constants.ts
E2E_DEMO_CRATE_PATH="/crate/ab65c378-fab9-42c0-96bb-c308d413cbbb"
# LOGIN_DEMO_PUBLIC_CRATE_TITLE in src/constants/publicCrate.constants.ts
E2E_DEMO_CRATE_TITLE_MARK="E2E Public Demo Crate"

e2e_port_is_listening() {
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"${E2E_PORT}" -sTCP:LISTEN >/dev/null 2>&1
    return
  fi

  if command -v ss >/dev/null 2>&1; then
    ss -ltn "( sport = :${E2E_PORT} )" | grep -q ":${E2E_PORT}"
    return
  fi

  curl -sS --max-time 2 "http://127.0.0.1:${E2E_PORT}/" >/dev/null 2>&1
}

assert_e2e_web_server_env() {
  if ! e2e_port_is_listening; then
    return 0
  fi

  local body
  # Do not use curl -f: without E2E mock env Next returns 404 and -f drops the HTML body.
  body="$(curl -sS --max-time 15 "http://127.0.0.1:${E2E_PORT}${E2E_DEMO_CRATE_PATH}" 2>/dev/null || true)"

  if printf '%s' "${body}" | grep -q "${E2E_DEMO_CRATE_TITLE_MARK}"; then
    return 0
  fi

  cat <<'EOF' >&2

E2E preflight failed: something is already listening on port 6767 without
NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED=1 (demo public crate/playlist routes are missing).

Stop that process and re-run, use pnpm test:e2e:ci (build:e2e + next start), or start dev with:
  NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED=1 pnpm dev -p 6767

See docs/handbook/platform.md (Playwright / public-crate E2E).
EOF
    exit 1
}

assert_e2e_web_server_env
bash "${ROOT}/scripts/ensure-playwright-chromium.sh"
unset NO_COLOR

if [[ "${E2E_COVERAGE:-}" == "1" ]]; then
  rm -rf "${ROOT}/coverage/e2e-raw" "${ROOT}/coverage/e2e-v8-server" "${ROOT}/coverage/e2e"
  mkdir -p "${ROOT}/coverage/e2e-raw/browser" "${ROOT}/coverage/e2e-v8-server" "${ROOT}/coverage/e2e"
fi

exec pnpm exec playwright test "$@"
