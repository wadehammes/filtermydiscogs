#!/usr/bin/env bash
# Sync pooled URLs in .env.local, unset stale shell DB exports, then verify or run Prisma.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="${ROOT}/.env.local"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Missing ${ENV_FILE}. Run: pnpm db:pull:prod (or db:pull:staging)" >&2
  exit 1
fi

node --experimental-strip-types \
  "${ROOT}/scripts/sync-pooled-database-url-from-postgres.ts" \
  "${ENV_FILE}"

unset DATABASE_URL DATABASE_URL_POOLED POSTGRES_URL DIRECT_URL
cd "${ROOT}"

if [[ $# -eq 0 ]]; then
  node --experimental-strip-types \
    "${ROOT}/scripts/verify-database-env-alignment.mjs" \
    .env.local
  exit 0
fi

exec pnpm exec dotenv-cli -o -e .env.local -- "$@"