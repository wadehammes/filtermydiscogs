#!/usr/bin/env bash
# Fetch production morning-brief pulse JSON for Cursor automations (morning brief Slack).
#
# Requires:
#   CRON_SECRET — same value as Vercel production (Bearer auth for /api/cron/morning-brief-pulse)
#
# Optional:
#   VERCEL_AUTOMATION_BYPASS_SECRET — x-vercel-protection-bypass when deployment protection blocks bots
#   MORNING_BRIEF_PULSE_URL — override endpoint (default: canonical production host)
#   MORNING_BRIEF_PULSE_USER_AGENT — default includes "Playwright" so the existing
#     Vercel firewall bypass for Playwright automation skips the Security Checkpoint
#
# Usage:
#   bash scripts/fetch-morning-brief-pulse.sh
#   bash scripts/fetch-morning-brief-pulse.sh --check   # exit 0 only when CRON_SECRET is set

set -euo pipefail

PULSE_URL="${MORNING_BRIEF_PULSE_URL:-https://www.filtermydisco.gs/api/cron/morning-brief-pulse}"
CHECK_ONLY=0

for arg in "$@"; do
  case "$arg" in
    --check) CHECK_ONLY=1 ;;
    -h | --help)
      awk 'NR == 1 { next } /^[^#]/ { exit } { print }' "$0"
      exit 0
      ;;
    *)
      echo "fetch-morning-brief-pulse: unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

if [[ -z "${CRON_SECRET:-}" ]]; then
  echo "fetch-morning-brief-pulse: CRON_SECRET is unset — add it under Cloud Agents → Secrets (not on the automation UI), same value as Vercel production, with this automation's Cloud environment selected. See docs/handbook/platform.md#cursor-automation-secrets." >&2
  exit 1
fi

if [[ "$CHECK_ONLY" -eq 1 ]]; then
  exit 0
fi

response_file="$(mktemp)"
trap 'rm -f "$response_file"' EXIT

PULSE_USER_AGENT="${MORNING_BRIEF_PULSE_USER_AGENT:-Playwright/filtermydiscogs-morning-brief}"

curl_args=(
  -sS
  -A "$PULSE_USER_AGENT"
  -H "Authorization: Bearer ${CRON_SECRET}"
)

if [[ -n "${VERCEL_AUTOMATION_BYPASS_SECRET:-}" ]]; then
  curl_args+=(-H "x-vercel-protection-bypass: ${VERCEL_AUTOMATION_BYPASS_SECRET}")
fi

http_code="$(
  curl "${curl_args[@]}" -o "$response_file" -w "%{http_code}" "$PULSE_URL" || true
)"

if [[ "$http_code" == "200" ]]; then
  cat "$response_file"
  exit 0
fi

if grep -q "Security Checkpoint" "$response_file" 2>/dev/null; then
  echo "fetch-morning-brief-pulse: blocked by Vercel Security Checkpoint — confirm the request User-Agent contains Playwright (firewall bypass) or set VERCEL_AUTOMATION_BYPASS_SECRET." >&2
  exit 1
fi

if [[ "$http_code" == "403" ]]; then
  echo "fetch-morning-brief-pulse: HTTP 403 from ${PULSE_URL} — verify CRON_SECRET matches Vercel production and is deployed." >&2
  exit 1
fi

echo "fetch-morning-brief-pulse: HTTP ${http_code} from ${PULSE_URL}" >&2
head -c 200 "$response_file" >&2 || true
echo >&2
exit 1