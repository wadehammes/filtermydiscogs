#!/usr/bin/env bash
set -euo pipefail

# postToolUse (Write|StrReplace): biome format + organize imports on the edited file (rhythm-app post-edit.sh parity).

source "$(dirname "$0")/_lib.sh"
hook_input

file="$(tool_file_path)"
[ -n "$file" ] || exit 0

abs="$(abs_path "$file")"
[ -f "$abs" ] || exit 0

root="$(project_dir)"
biome="$root/node_modules/.bin/biome"
[ -x "$biome" ] || exit 0

case "$abs" in
  *.ts | *.tsx | *.js | *.jsx | *.mjs | *.cjs | *.json | *.jsonc | *.css) ;;
  *) exit 0 ;;
esac

"$biome" check --write --no-errors-on-unmatched "$abs" >/dev/null 2>&1 || true

case "$abs" in
  */src/*.css | */e2e/*.css)
    if command -v pnpm >/dev/null 2>&1; then
      (cd "$root" && pnpm exec stylelint --fix "$abs" >/dev/null 2>&1) || true
    fi
    ;;
esac