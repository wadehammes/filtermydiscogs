# Maintainer locale (all Cursor automations)

Single source of truth for **human-facing dates and times** in automation output (Slack, run summaries, GitHub comments when pasted for the maintainer).

**LLMs:** Interactive agents use this file only when formatting maintainer-facing times or editing automations. For bot policy, read [agent-workflow.md → Cursor automations](../../docs/handbook/agent-workflow.md#cursor-automations-scheduled-agents) — not every runbook under `.cursor/automations/`.

## Locale

| Field | Value |
| ----- | ----- |
| **Timezone** | `America/New_York` (US Eastern) |
| **Home** | Wilmington, NC |
| **Time label** | **`ET`** (e.g. `6:54am ET`, `12:47pm ET Saturday`) |

Do **not** use Chicago, Central, `America/Chicago`, or unlabeled local times that imply another zone.

## Rules

1. **Titles and day boundaries** — Use the maintainer’s **local calendar date** in `America/New_York` for headings (`Monday, December 8, 2025`) and phrases like “Saturday vs Sunday” in traffic notes.
2. **Clock times** — Convert deploy promotes, Sentry `last seen`, CI failure times, and any prose time to **`America/New_York`** and suffix **`ET`**.
3. **UTC** — Optional in parentheses for debugging only; prefer **ET** in the main sentence.
4. **Relative windows** — Sentry/Vercel query windows stay as documented (`24h`, `7d`, `firstSeen:-24h`); only **display** to the maintainer uses ET.
5. **Schedules** — Cursor cron examples use **`America/New_York`** (e.g. daily **7:00 AM ET** morning brief, weekly hygiene off-peak ET).

## Applies to

Every file under [`.cursor/automations/`](./):

- [morning-production-health-brief.md](./morning-production-health-brief.md)
- [sentry-incident-investigation.md](./sentry-incident-investigation.md)
- [test-coverage.md](./test-coverage.md)
- [pr-stack-hygiene.md](./pr-stack-hygiene.md)
- [weekly-ops-health.md](./weekly-ops-health.md)
- [sentry-feedback-digest.md](./sentry-feedback-digest.md)
- [release-readiness-brief.md](./release-readiness-brief.md)
- [post-merge-staging-smoke.md](./post-merge-staging-smoke.md)
- [handbook-fallow-drift.md](./handbook-fallow-drift.md)
- [automation-session-start.md](./automation-session-start.md) (every run — token load order)
- [automation-trigger-scope.md](./automation-trigger-scope.md) (scheduler JSON — first turn)
- [automation-model-tier.md](./automation-model-tier.md) (maintainer model picker)
- [automation-pr-dedup.md](./automation-pr-dedup.md) (before any automation opens a PR)
- [templates/](./templates/) (Slack/run-summary examples — compose time only)

Interactive agents echoing automation-style digests should use the same locale unless the user asks otherwise.

Automations that open PRs must follow [automation-pr-dedup.md](./automation-pr-dedup.md) **before** `st create` / `st ss --auto` (search open PRs to `staging`; defer when work is already covered).

## Cursor Instructions (immutable)

Each automation’s **Instructions** field is set **once** — see [README.md](./README.md) and each runbook’s **Maintainer — Cursor UI** section. Policy changes happen **only** in the runbook `.md` on **`staging`**.

## Token efficiency

All automations: [automation-session-start.md](./automation-session-start.md). Handbook index: [agent-workflow.md → Context efficiency](../../docs/handbook/agent-workflow.md#context-efficiency-tokens).