#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
git -C "${root}" fetch --tags origin -q 2>/dev/null || true
RELEASE_TAG_LIST="$(git -C "${root}" tag -l 'v*' | LC_ALL=C sort -V)"
export RELEASE_TAG_LIST
node "${root}/scripts/releaseTag.mjs" next