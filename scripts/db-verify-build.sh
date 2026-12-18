#!/usr/bin/env bash
# Fail Vercel/CI builds when DATABASE_URL is set but the DB contract signature
# does not match src/prisma/contract.json (prevents shipping a new bundle ahead of the DB).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

MIGRATE_URL=""
if MIGRATE_URL="$(pnpm --silent db:resolve-migrate-url 2>/dev/null)"; then
  :
else
  MIGRATE_URL=""
fi

if [[ -z "${MIGRATE_URL}" ]]; then
  echo "db-verify-build: no DATABASE_URL — skipping contract verify (local build)."
  exit 0
fi

export DATABASE_URL="${MIGRATE_URL}"

echo "db-verify-build: verifying database contract signature…"
if pnpm exec prisma db verify; then
  echo "db-verify-build: OK"
  exit 0
fi

echo "db-verify-build: FAILED — database contract does not match this build." >&2
echo "See docs/handbook/database.md#production--preview-database-releases" >&2
exit 1