#!/usr/bin/env bash
# Block mutating Prisma CLI against production from a laptop (.env.local).
# Production DDL runs only in CI/Vercel via scripts/migrate-deploy.sh (prisma db migrate).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="${FMD_GUARD_ENV_FILE:-${ROOT}/.env.local}"

if [[ "${FMD_PRISMA_DEPLOY_PIPELINE:-}" == "1" ]]; then
  exit 0
fi

if [[ "${1:-}" != "mutate" ]]; then
  echo "guard-local-database-mutation: internal usage — mutate" >&2
  exit 1
fi

read_target() {
  if [[ -f "${ENV_FILE}" ]]; then
    grep -E '^FMD_DATABASE_TARGET=' "${ENV_FILE}" | tail -1 | cut -d= -f2- | tr -d '\r' || true
  fi
}

TARGET="$(read_target)"

if [[ "${TARGET}" != "production" ]]; then
  exit 0
fi

cat >&2 <<'EOF'
Refusing mutating Prisma against production from this machine.

Production Postgres may only change through committed migrations applied during
Vercel/CI build (scripts/migrate-deploy.sh → prisma db migrate --to production).

This repo blocks prisma db update, db sign, and local db migrate when
.env.local is stamped FMD_DATABASE_TARGET=production (from pnpm db:pull:prod).

Before a release tag: pnpm db:release-preflight:production (read-only).
Ship schema changes: merge migrations to staging, then release / production deploy.

See docs/handbook/database.md#production--preview-database-releases
EOF

exit 1