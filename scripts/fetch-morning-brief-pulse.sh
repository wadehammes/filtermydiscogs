#!/usr/bin/env bash
# Fetch production morning-brief pulse JSON for Cursor automations (morning brief Slack).
#
# Requires:
#   CRON_SECRET — same value as Vercel production (Bearer auth for /api/cron/morning-brief-pulse)
#
# Optional:
#   VERCEL_AUTOMATION_BYPASS_SECRET — x-vercel-protection-bypass when deployment protection blocks bots
#   MORNING_BRIEF_PULSE_URL — override endpoint (default: canonical production host)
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
      sed -n '2,13p' "$0"
      exit 0
      ;;
    *)
      echo "fetch-morning-brief-pulse: unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

if [[ -z "${CRON_SECRET:-}" ]]; then
  echo "fetch-morning-brief-pulse: CRON_SECRET is unset — add it to this automation's secrets (same value as Vercel project env CRON_SECRET). See .cursor/automations/morning-production-health-brief.md → Maintainer setup." >&2
  exit 1
fi

if [[ "$CHECK_ONLY" -eq 1 ]]; then
  exit 0
fi

curl_args=(
  -fsS
  -H "Authorization: Bearer ${CRON_SECRET}"
)

if [[ -n "${VERCEL_AUTOMATION_BYPASS_SECRET:-}" ]]; then
  curl_args+=(-H "x-vercel-protection-bypass: ${VERCEL_AUTOMATION_BYPASS_SECRET}")
fi

http_code="$(
  curl "${curl_args[@]}" -o /tmp/fmd-morning-brief-pulse.json -w "%{http_code}" "$PULSE_URL" || true
)"

if [[ "$http_code" == "403" ]]; then
  echo "fetch-morning-brief-pulse: HTTP 403 from ${PULSE_URL} — verify CRON_SECRET matches Vercel production and is deployed." >&2
  exit 1
fi

if [[ "$http_code" != "200" ]]; then
  if grep -q "Security Checkpoint" /tmp/fmd-morning-brief-pulse.json 2>/dev/null; then
    echo "fetch-morning-brief-pulse: blocked by Vercel Security Checkpoint — set VERCEL_AUTOMATION_BYPASS_SECRET (Vercel project protection bypass for automation) on this automation." >&2
  else
    echo "fetch-morning-brief-pulse: HTTP ${http_code} from ${PULSE_URL}" >&2
    head -c 200 /tmp/fmd-morning-brief-pulse.json >&2 || true
    echo >&2
  fi
  exit 1
fi

cat /tmp/fmd-morning-brief-pulse.json