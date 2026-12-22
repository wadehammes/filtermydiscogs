#!/usr/bin/env bash
# Read-only release gate: env pull, migration check, db migrate --dry-run (permit-policy-change).
# Contract verify runs in db-verify-build.sh after migrate on Vercel build — not here.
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

prisma_db() {
  NODE_NO_WARNINGS=1 pnpm exec dotenv-cli -o -e "${ENV_FILE}" -- prisma "$@"
}

echo "db-release-preflight: pulling ${VERCEL_ENV} env"
if ! vercel env pull "${ENV_FILE}" --environment="${VERCEL_ENV}" --yes >/dev/null; then
  echo "db-release-preflight: vercel env pull failed — run manually for details." >&2
  exit 1
fi

node --experimental-strip-types \
  "${ROOT}/scripts/sync-pooled-database-url-from-postgres.ts" \
  "${ENV_FILE}" >/dev/null 2>&1 || true

unset DATABASE_URL DATABASE_URL_POOLED POSTGRES_URL DIRECT_URL

pnpm exec prisma contract emit --quiet

CLIENT_HASH="$(
  node -e "const c=require('./src/prisma/contract.json'); process.stdout.write(c.storage.storageHash);"
)"
echo "db-release-preflight: contract ${CLIENT_HASH:0:12}…"

if ! NODE_NO_WARNINGS=1 node --experimental-strip-types \
  "${ROOT}/scripts/verify-database-env-alignment.mjs" "${ENV_FILE}" >/dev/null; then
  echo "db-release-preflight: env alignment failed." >&2
  NODE_NO_WARNINGS=1 node --experimental-strip-types \
    "${ROOT}/scripts/verify-database-env-alignment.mjs" "${ENV_FILE}" >&2
  exit 1
fi

echo "db-release-preflight: migration check"
pnpm exec prisma migration check --quiet

echo "db-release-preflight: migrate dry-run --to ${MIGRATE_REF}"
prisma_db db migrate --dry-run --to "${MIGRATE_REF}" --permit-policy-change --no-advance-ref --quiet

if [[ "${TARGET}" == "preview" ]]; then
  echo "db-release-preflight: db update dry-run (preview only)"
  prisma_db db update --dry-run --quiet
fi

echo "db-release-preflight: OK (${TARGET}) — DDL on Vercel build; verify in db-verify-build.sh after migrate."