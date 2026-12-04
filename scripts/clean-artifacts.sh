#!/usr/bin/env bash
set -euo pipefail

# Remove gitignored build/test/cache artifacts under the repo root (never .env.local or node_modules).
# Usage: bash scripts/clean-artifacts.sh [--dry-run]

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

DRY_RUN=0
for arg in "$@"; do
  case "$arg" in
    --dry-run)
      DRY_RUN=1
      ;;
    -h | --help)
      echo "Usage: bash scripts/clean-artifacts.sh [--dry-run]"
      echo "Removes local Next/Jest/Playwright/Fallow outputs listed in .gitignore (see handbook)."
      exit 0
      ;;
    *)
      echo "clean-artifacts: unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

remove_rel_path() {
  local rel="$1"
  if [[ "$rel" == /* ]] || [[ "$rel" == *".."* ]]; then
    echo "clean-artifacts: refused unsafe path: $rel" >&2
    exit 1
  fi
  if [[ ! -e "$rel" && ! -L "$rel" ]]; then
    return 0
  fi
  if [[ "$DRY_RUN" -eq 1 ]]; then
    echo "would remove: $rel"
  else
    echo "removing: $rel"
    rm -rf "$rel"
  fi
}

# Directories and files at repo root (must stay in sync with .gitignore + handbook).
DIRS=(
  .next
  out
  build
  coverage
  test-results
  playwright-report
  .swc
  .pnpm-store
)
FILES=(
  tsconfig.tsbuildinfo
  .json
  .key
  .fallow-health-snapshot.json
  lighthouse-report.html
  public/sitemap.xml
  public/rss-en.xml
  public/rss-es.xml
)

for dir in "${DIRS[@]}"; do
  remove_rel_path "$dir"
done

for file in "${FILES[@]}"; do
  remove_rel_path "$file"
done

shopt -s nullglob
for path in .fallow-*.json public/generated-sitemap-*.xml npm-debug.log* yarn-debug.log* yarn-error.log*; do
  remove_rel_path "$path"
done
shopt -u nullglob

# Fallow workspace cache (policy *.jsonc under .fallow/ stays tracked).
if [[ -d .fallow ]]; then
  shopt -s nullglob dotglob
  for entry in .fallow/*; do
    base="$(basename "$entry")"
    if [[ "$base" == .gitignore ]]; then
      continue
    fi
    case "$base" in
      *.jsonc)
        continue
        ;;
    esac
    remove_rel_path "$entry"
  done
  shopt -u nullglob dotglob
fi

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "clean-artifacts: dry run complete (no files removed)."
else
  echo "clean-artifacts: done."
fi