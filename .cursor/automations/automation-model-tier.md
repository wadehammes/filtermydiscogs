# Automation model tier (token + cost)

**Applies to:** Cursor **Cloud Agent** / scheduled automation **model** picker — not interactive IDE sessions.

**Goal:** Slack-only and read-only digests need less reasoning depth than TDD fix runs. Smaller models cut cost and latency when policy is already in git runbooks.

## Tiers

| Tier | Use for | Model guidance (Cursor UI) |
| ---- | ------- | -------------------------- |
| **Digest** | Slack-only runbooks: [sentry-feedback-digest.md](./sentry-feedback-digest.md), [release-readiness-brief.md](./release-readiness-brief.md), [post-merge-staging-smoke.md](./post-merge-staging-smoke.md) | Prefer **fast / default** composer-class model. Load **Run path** + [automation-slack-readability.md](./automation-slack-readability.md) + [templates/](./templates/) only when writing output. |
| **Ops report** | [morning-production-health-brief.md](./morning-production-health-brief.md), [weekly-ops-health.md](./weekly-ops-health.md), [handbook-fallow-drift.md](./handbook-fallow-drift.md) (Slack-first), [pr-stack-hygiene.md](./pr-stack-hygiene.md) (comment-only unless CI fix) | **Medium** tier when MCP queries are heavy; **fast** when script output (`ops-health`, `pr-hygiene.sh`) carries most facts. Slack layout: [automation-slack-readability.md](./automation-slack-readability.md). |
| **Fix** | [sentry-incident-investigation.md](./sentry-incident-investigation.md), [test-coverage.md](./test-coverage.md) PR slots, optional PR branches from morning/weekly/handbook bots | **Higher** reasoning model — TDD, handbook non-negotiables, stacked PRs. Keep [automation-session-start.md](./automation-session-start.md) load order. |

## Rules

1. **Do not** upgrade model to work around missing runbook policy — fix the runbook or trigger payload instead.
2. **Split runs:** morning brief on **Digest/Ops** model; if optional PR gates pass, a **separate** scheduled [sentry-incident-investigation.md](./sentry-incident-investigation.md) run on **Fix** tier with `sentry_issue_url` in the trigger is cheaper than one max-model run doing Slack + full TDD.
3. **MCP:** model tier does not replace bounded queries in [automation-session-start.md](./automation-session-start.md) (one issue, `--json` limits).

## Maintainer setup

| Automation | Suggested tier |
| ---------- | -------------- |
| Sentry feedback digest | Digest |
| Release readiness | Digest |
| Post-merge smoke advisor | Digest |
| Morning production brief | Ops report |
| Weekly ops health | Ops report (Fix only if opening dep PR) |
| Handbook/Fallow drift | Ops report (Fix only if optional PR opens) |
| PR stack hygiene | Ops report |
| Sentry incident investigation | Fix |
| Test coverage | Fix |

Update model in Cursor automation settings when you add a new runbook; link this file from [agent-workflow.md → Cursor automations](../../docs/handbook/agent-workflow.md#cursor-automations-scheduled-agents).