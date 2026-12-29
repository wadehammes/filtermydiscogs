#!/usr/bin/env bash
set -euo pipefail

# sessionStart: handbook + token budget (automatic — no paste required).
# Full routing map: docs/handbook/llms.md. Optional templates: .cursor/prompts/cheap-session.md

source "$(dirname "$0")/_lib.sh"

root="$(pwd)"
map_file="$root/docs/handbook/llms.md"

[ -f "$map_file" ] || exit 0

# Authoritative model policy is always in AGENTS.md + automation-model-tier.md (sessionStart may run late on cloud).
model_policy=$'\nModel (mandatory): Composer 2.5 only — never third-party (Claude/GPT/Gemini/…) or Grok. See .cursor/automations/automation-model-tier.md; omit model on CreateAgent workers.'

cloud_ui=""
if is_cloud_agent_runtime; then
  cloud_ui=$'\nCloud UI: set Cloud Agents default model and each Automation to Composer 2.5 (environment.json cannot set model).'
fi

ctx="$(cat <<EOF
Handbook (automatic): read docs/handbook/non-negotiables.md once per task, then only matching rows in docs/handbook/llms.md (+ one llms-tasks.md section when needed). Do not load whole conventions.md or patterns.md. AGENTS.md and .cursor/rules/ apply; no need to re-read the full llms table each turn.${model_policy}${cloud_ui}

Token budget (automatic): Grep/Glob before Read; prefer git diff -U20 from merge base for review; each routed handbook chapter once per task; st view --json once per task; no /handbook-review or reviewer subagents unless the user asks. App Router / bundle / runtime verify: llms.md row → .cursor/skills/nextjs-agent-skills/SKILL.md (one global skill max). While iterating: pnpm test:changed. Before commit, PR-ready, or st ss: pnpm lint:all and pnpm test:e2e (§9).
EOF
)"

advise_context "$ctx"
exit 0