#!/usr/bin/env bash
set -euo pipefail

# Test helper: exit 0 + print "ok" when the line is mechanical lint for spec-pair exemption.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=scripts/spec-pair-export-shape-lines.sh
source "$ROOT/scripts/spec-pair-export-shape-lines.sh"

line="${1:-}"
if is_mechanical_lint_diff_line "$line"; then
  printf "ok\n"
else
  printf "fail\n"
  exit 1
fi