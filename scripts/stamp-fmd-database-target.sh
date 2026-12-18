#!/usr/bin/env bash
# Record which Vercel DB target .env.local points at (used by guard-local-database-mutation.sh).
set -euo pipefail

TARGET="${1:-}"
ENV_FILE="${2:-.env.local}"

if [[ "${TARGET}" != "production" && "${TARGET}" != "preview" && "${TARGET}" != "development" ]]; then
  echo "usage: stamp-fmd-database-target.sh production|preview|development [.env.local]" >&2
  exit 1
fi

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "stamp-fmd-database-target: missing ${ENV_FILE}" >&2
  exit 1
fi

tmp="$(mktemp)"
grep -v '^FMD_DATABASE_TARGET=' "${ENV_FILE}" > "${tmp}" || true
mv "${tmp}" "${ENV_FILE}"
printf '\n# Set by scripts/pull-db-env.sh — do not copy production URLs without understanding guard-local-database-mutation.sh\nFMD_DATABASE_TARGET=%s\n' "${TARGET}" >> "${ENV_FILE}"