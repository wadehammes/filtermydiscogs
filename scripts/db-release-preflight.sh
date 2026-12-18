#!/usr/bin/env bash
# Read-only release gate: pull target env, verify contract + dry-run reconcile/migrate plan.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

TARGET="${1:-}"
if [[ "${TARGET}" != "preview" && "${TARGET}" != "production" ]]; then
  echo "usage: db-release-preflight.sh preview|production" >&2
  exit 1
fi

if ! command -v vercel >/dev/null; then
  echo "vercel CLI is required (vercel login)." >&2
  exit 1
fi

ENV_FILE="${ROOT}/.env.release-preflight-${TARGET}"
VERCEL_ENV="preview"
if [[ "${TARGET}" == "production" ]]; then
  VERCEL_ENV="production"
fi

echo "db-release-preflight: pulling ${VERCEL_ENV} env → ${ENV_FILE}"
vercel env pull "${ENV_FILE}" --environment="${VERCEL_ENV}" --yes

node --experimental-strip-types \
  "${ROOT}/scripts/sync-pooled-database-url-from-postgres.ts" \
  "${ENV_FILE}" 2>/dev/null || true

unset DATABASE_URL DATABASE_URL_POOLED POSTGRES_URL DIRECT_URL

pnpm contract:emit

CLIENT_HASH="$(
  node -e "const c=require('./src/prisma/contract.json'); process.stdout.write(c.storage.storageHash);"
)"
echo "db-release-preflight: committed contract storageHash ${CLIENT_HASH}"

if ! node --experimental-strip-types \
  "${ROOT}/scripts/verify-database-env-alignment.mjs" "${ENV_FILE}"; then
  echo "db-release-preflight: env alignment failed." >&2
  exit 1
fi

echo "db-release-preflight: prisma db verify (${TARGET})"
if ! pnpm exec dotenv-cli -o -e "${ENV_FILE}" -- prisma db verify; then
  echo "db-release-preflight: verify failed — apply database.md checklist before release." >&2
  exit 1
fi

echo "db-release-preflight: migration status (${TARGET})"
pnpm exec dotenv-cli -o -e "${ENV_FILE}" -- prisma migration status

echo "db-release-preflight: db update dry-run (${TARGET})"
pnpm exec dotenv-cli -o -e "${ENV_FILE}" -- prisma db update --dry-run

echo "db-release-preflight: OK (${TARGET})"