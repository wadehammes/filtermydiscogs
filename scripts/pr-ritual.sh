#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

PUSH=0
FULL=0
for arg in "$@"; do
  case "$arg" in
    --push) PUSH=1 ;;
    --full) FULL=1 ;;
    -h | --help)
      echo "Usage: bash scripts/pr-ritual.sh [--full] [--push]"
      echo "  --full  mise run pr-prep (lint:all, handbook, test:changed, fallow)"
      echo "  --push  st ss --auto after gates"
      exit 0
      ;;
    *)
      echo "pr-ritual: unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

if command -v st >/dev/null 2>&1; then
  st view --json >/dev/null 2>&1 || true
fi

git fetch origin staging --quiet 2>/dev/null || true

if [ "$FULL" = "1" ]; then
  mise run pr-prep
else
  bash scripts/prep-push.sh
fi

if [ "$PUSH" = "1" ]; then
  st ss --auto
fi