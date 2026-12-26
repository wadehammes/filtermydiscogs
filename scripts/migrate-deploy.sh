#!/usr/bin/env bash
# Apply pending migrations during CI/Vercel builds.
# Retries transient P1001 errors from Prisma Postgres cold starts / build-network blips.
# Migrate URL from readMainDatabaseUrlFromEnv (src/lib/databaseUrlEnv.ts, prisma.config.ts).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

append_connect_timeout() {
  local url="$1"
  if [[ "$url" == *"connect_timeout="* ]]; then
    printf '%s' "$url"
    return
  fi
  if [[ "$url" == *"?"* ]]; then
    printf '%s' "${url}&connect_timeout=30"
  else
    printf '%s' "${url}?connect_timeout=30"
  fi
}

MIGRATE_URL=""
if MIGRATE_URL="$(pnpm --silent db:resolve-migrate-url 2>/dev/null)"; then
  :
else
  MIGRATE_URL=""
fi

if [ -z "${MIGRATE_URL:-}" ]; then
  echo "Skipping prisma migrate deploy (no DIRECT_URL, POSTGRES_URL, or DATABASE_URL)."
  exit 0
fi

export DATABASE_URL="$(append_connect_timeout "$MIGRATE_URL")"
export FMD_PRISMA_DEPLOY_PIPELINE=1

echo "migrate-deploy: prisma migration check"
pnpm exec prisma migration check

MIGRATE_REF=""
MIGRATE_EXTRA=()
case "${VERCEL_ENV:-}" in
  production)
    MIGRATE_REF="production"
    MIGRATE_EXTRA=(--to production --permit-policy-change)
    ;;
  preview)
    MIGRATE_REF="preview"
    MIGRATE_EXTRA=(--to preview --permit-policy-change)
    ;;
  development)
    MIGRATE_REF="preview"
    MIGRATE_EXTRA=(--to preview --permit-policy-change)
    ;;
  *)
    if [[ -n "${CI:-}" && "${CI:-}" != "false" ]]; then
      MIGRATE_REF="preview"
      MIGRATE_EXTRA=(--to preview --permit-policy-change)
    fi
    ;;
esac

if [[ -n "${MIGRATE_REF}" ]]; then
  echo "migrate-deploy: targeting ref ${MIGRATE_REF} (VERCEL_ENV=${VERCEL_ENV:-unset})"
else
  echo "migrate-deploy: no VERCEL_ENV — applying pending migrations to emitted contract"
fi

MAX_ATTEMPTS="${PRISMA_MIGRATE_DEPLOY_ATTEMPTS:-5}"
RETRY_DELAY_SEC="${PRISMA_MIGRATE_DEPLOY_RETRY_DELAY_SEC:-5}"

attempt=1
while [ "$attempt" -le "$MAX_ATTEMPTS" ]; do
  echo "Running prisma db migrate (attempt ${attempt}/${MAX_ATTEMPTS})..."
  if pnpm exec prisma db migrate --yes "${MIGRATE_EXTRA[@]}"; then
    echo "Migrations applied successfully."
    SIGN_EXTRA=(--no-advance-ref)
    if [[ "${MIGRATE_REF}" == "production" ]]; then
      SIGN_EXTRA+=(--force)
    fi
    if [[ -n "${MIGRATE_REF}" ]]; then
      echo "migrate-deploy: prisma db sign ${MIGRATE_REF} (profile/capability signature after migrate)…"
      pnpm exec prisma db sign "${MIGRATE_REF}" "${SIGN_EXTRA[@]}"
    else
      echo "migrate-deploy: prisma db sign (profile/capability signature after migrate)…"
      pnpm exec prisma db sign "${SIGN_EXTRA[@]}"
    fi
    exit 0
  fi

  if [ "$attempt" -eq "$MAX_ATTEMPTS" ]; then
    echo "prisma db migrate failed after ${MAX_ATTEMPTS} attempts."
    exit 1
  fi

  echo "Attempt ${attempt} failed (often P1001 on Prisma Postgres cold start); retrying in ${RETRY_DELAY_SEC}s..."
  sleep "$RETRY_DELAY_SEC"
  RETRY_DELAY_SEC=$((RETRY_DELAY_SEC * 2))
  attempt=$((attempt + 1))
done