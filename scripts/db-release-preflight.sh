#!/usr/bin/env bash
# Read-only release gate: migration check, advisory db verify, status + migrate --show (permit-policy-change).
# Hard-fail: env alignment, migration check, migrate preview. Verify is enforced in db-verify-build.sh after migrate.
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
MIGRATE_REF="preview"
if [[ "${TARGET}" == "production" ]]; then
  VERCEL_ENV="production"
  MIGRATE_REF="production"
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

echo "db-release-preflight: prisma migration check"
pnpm exec prisma migration check

echo "db-release-preflight: prisma db verify (${TARGET}) (informational — deploy build enforces after migrate)"
if pnpm exec dotenv-cli -o -e "${ENV_FILE}" -- prisma db verify; then
  echo "db-release-preflight: verify OK (${TARGET})"
else
  echo "db-release-preflight: verify not aligned yet (expected when pending migrations ship the contract) — Vercel pnpm build runs migrate then db-verify-build.sh." >&2
fi

echo "db-release-preflight: migration status --to ${MIGRATE_REF} (${TARGET})"
pnpm exec dotenv-cli -o -e "${ENV_FILE}" -- prisma migration status --to "${MIGRATE_REF}"

echo "db-release-preflight: db migrate --show --to ${MIGRATE_REF} --permit-policy-change (${TARGET})"
pnpm exec dotenv-cli -o -e "${ENV_FILE}" -- prisma db migrate --show --to "${MIGRATE_REF}" --permit-policy-change --no-advance-ref

if [[ "${TARGET}" == "preview" ]]; then
  echo "db-release-preflight: db update dry-run (preview reconcile path only — not for production)"
  pnpm exec dotenv-cli -o -e "${ENV_FILE}" -- prisma db update --dry-run
fi

echo "db-release-preflight: OK (${TARGET}) — apply DDL only on Vercel build (pnpm build), not manually on production."