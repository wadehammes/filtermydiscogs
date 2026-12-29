#!/usr/bin/env bash
set -euo pipefail

# sessionStart: handbook + token budget (automatic — no paste required).
# Full routing map: docs/handbook/llms.md. Optional templates: .cursor/prompts/cheap-session.md

source "$(dirname "$0")/_lib.sh"

root="$(pwd)"
map_file="$root/docs/handbook/llms.md"

[ -f "$map_file" ] || exit 0

cloud_model=""
if [ "${CURSOR_AGENT:-}" = "1" ]; then
  cloud_model=$'\nCloud model (mandatory): Composer 2.5 only — .cursor/automations/automation-model-tier.md. Do not spawn CreateAgent with another model; omit model on workers. If this session is not Composer 2.5, tell the maintainer to fix Cloud Agents default model and per-automation picker (environment.json cannot set model).'
fi

ctx="$(cat <<EOF
Handbook (automatic): read docs/handbook/non-negotiables.md once per task, then only matching rows in docs/handbook/llms.md (+ one llms-tasks.md section when needed). Do not load whole conventions.md or patterns.md. AGENTS.md and .cursor/rules/ apply; no need to re-read the full llms table each turn.${cloud_model}

Token budget (automatic): Grep/Glob before Read; prefer git diff -U20 from merge base for review; each routed handbook chapter once per task; st view --json once per task; no /handbook-review or reviewer subagents unless the user asks. App Router / bundle / runtime verify: llms.md row → .cursor/skills/nextjs-agent-skills/SKILL.md (one global skill max). While iterating: pnpm test:changed. Before commit, PR-ready, or st ss: pnpm lint:all and pnpm test:e2e (§9).
EOF
)"

advise_context "$ctx"
exit 0