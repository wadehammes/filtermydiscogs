#!/usr/bin/env bash
set -euo pipefail

MODE="${1:-}"
shift || true

if [[ "${MODE}" != "mutate" && "${MODE}" != "ro" ]]; then
  echo "usage: run-prisma-with-local-env.sh mutate|ro <prisma-subcommand> …" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

if [[ "${MODE}" == "mutate" ]]; then
  bash "${ROOT}/scripts/guard-local-database-mutation.sh" mutate
fi

pnpm exec dotenv-cli -o -e .env.local -- prisma "$@"