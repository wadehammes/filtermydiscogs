#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
tag="${1:-}"
if [[ -z "${tag}" ]]; then
  echo "usage: validate-release-tag.sh <tag>" >&2
  exit 1
fi
node "${root}/scripts/releaseTag.mjs" validate "${tag}"