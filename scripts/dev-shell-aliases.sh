#!/usr/bin/env bash

fmd() {
  local root
  root="$(git rev-parse --show-toplevel 2>/dev/null)" || root="${FMD_REPO:-$HOME/Repos/filtermydiscogs}"
  cd "$root" || return 1
}

fmd_prep() {
  fmd && mise run pr-prep
}

fmd_push_prep() {
  fmd && bash scripts/prep-push.sh
}

fmd_ritual() {
  fmd && bash scripts/pr-ritual.sh "$@"
}

fmd_hygiene() {
  fmd && bash scripts/pr-hygiene.sh "$@"
}

fmd_weekly_ops() {
  fmd && bash scripts/weekly-ops.sh
}

fmd_dev() {
  fmd && pnpm dev
}

fmd_stack() {
  fmd && st view --json
}

if [ -n "${ZSH_VERSION:-}" ]; then
  :
elif [ -n "${BASH_VERSION:-}" ] && [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
  echo "Source this file: source scripts/dev-shell-aliases.sh" >&2
  exit 1
fi