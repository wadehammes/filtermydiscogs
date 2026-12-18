#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

run_verify_vercel_team() {
  command -v curl >/dev/null || {
    echo "curl is required." >&2
    exit 1
  }
  command -v node >/dev/null || {
    echo "node is required." >&2
    exit 1
  }
  bash "${root}/scripts/verify-vercel-for-release.sh"
}

run_release() {
  local release_tag="${1:-${RELEASE_TAG:-}}"

  if [[ "$(git -C "${root}" branch --show-current)" != "staging" ]]; then
    echo "release can only be run from staging branch." >&2
    exit 1
  fi

  run_verify_vercel_team
  bash "${root}/scripts/db-release-preflight.sh" production

  if [[ -z "${release_tag}" ]]; then
    release_tag="$(bash "${root}/scripts/suggest-release-tag.sh")"
    echo "Using tag ${release_tag}"
  fi

  bash "${root}/scripts/validate-release-tag.sh" "${release_tag}"
  git -C "${root}" tag "${release_tag}"
  git -C "${root}" push origin "${release_tag}"
  bash "${root}/scripts/watch-release.sh" "${release_tag}"
}

case "${1:-}" in
  verify-vercel-team)
    run_verify_vercel_team
    ;;
  "")
    run_release ""
    ;;
  *)
    run_release "$1"
    ;;
esac