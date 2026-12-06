#!/usr/bin/env bash
set -euo pipefail

# Every client endpoint MSW spec must import test factories (no raw JSON bodies in mocks).
# Exempt: http.spec.ts (Response helpers only).

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ENDPOINTS_DIR="src/api/endpoints"
failed=0

for spec in "${ENDPOINTS_DIR}"/*.spec.ts; do
  base="$(basename "$spec")"
  if [[ "$base" == "http.spec.ts" ]]; then
    continue
  fi

  if ! grep -q 'from "src/tests/factories/' "$spec"; then
    echo "endpoint-factory-check: ${spec} must import src/tests/factories/*" >&2
    failed=1
  fi
done

for module in "${ENDPOINTS_DIR}"/*.ts; do
  base="$(basename "$module")"
  [[ "$base" == *.spec.ts ]] && continue
  [[ "$base" == "http.ts" ]] && continue

  name="${base%.ts}"
  if [[ "$name" == "collection" ]]; then
    if [[ ! -f "${ENDPOINTS_DIR}/collection.spec.ts" || ! -f "${ENDPOINTS_DIR}/collection.rating.spec.ts" ]]; then
      echo "endpoint-factory-check: collection endpoints require collection.spec.ts and collection.rating.spec.ts" >&2
      failed=1
    fi
    continue
  fi

  if [[ ! -f "${ENDPOINTS_DIR}/${name}.spec.ts" ]]; then
    echo "endpoint-factory-check: missing spec for ${module}" >&2
    failed=1
  fi
done

if [[ "$failed" -ne 0 ]]; then
  exit 1
fi

echo "endpoint-factory-check: ok"