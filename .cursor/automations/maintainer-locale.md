# Maintainer locale (all Cursor automations)

Single source of truth for **human-facing dates and times** in automation output (Slack, run summaries, GitHub comments when pasted for the maintainer).

**LLMs:** Interactive agents use this file only when formatting maintainer-facing times or editing automations. For bot policy, read [agent-workflow.md → Cursor automations](../../docs/handbook/agent-workflow.md#cursor-automations-scheduled-agents) — not every runbook under `.cursor/automations/`.

## Locale

| Field | Value |
| ----- | ----- |
| **Timezone** | `America/New_York` (US Eastern) |
| **Home** | Wilmington, NC |
| **Time label** | **`ET`** (e.g. `6:54am ET`, `12:47pm ET Saturday`) |
| **Default PR assignee** | `wadehammes` — most automations run [automation-pr-dedup.md → After open or update](./automation-pr-dedup.md#after-open-or-update-automations--assign-maintainer) after **`open_git_pr`** |
| **Test coverage PR reviewer** | `wadehammes` — [test-coverage.md](./test-coverage.md) requests review only; **no assignee** ([automation-pr-dedup → Request maintainer as reviewer](./automation-pr-dedup.md#request-maintainer-as-reviewer-test-coverage-only)) |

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
- [deep-bug-scan.md](./deep-bug-scan.md)
- [automation-session-start.md](./automation-session-start.md) (every run — token load order)
- [automation-trigger-scope.md](./automation-trigger-scope.md) (scheduler JSON — first turn)
- [automation-model-tier.md](./automation-model-tier.md) (maintainer model picker)
- [automation-pr-dedup.md](./automation-pr-dedup.md) (before any automation opens a PR)
- [automation-memories.md](./automation-memories.md) + [MEMORIES.md](./MEMORIES.md) (cross-run dedup ledger)
- [automation-slack-readability.md](./automation-slack-readability.md) (Slack layout — compose time only)
- [templates/](./templates/) (Slack/run-summary examples — compose time only)

Interactive agents echoing automation-style digests should use the same locale unless the user asks otherwise.

Automations that open PRs must follow [automation-pr-dedup.md](./automation-pr-dedup.md) **before** `st create` / **`open_git_pr`** (search open PRs to `staging`; defer when work is already covered). Create PRs with **`open_git_pr`**, not `gh`.

## Automation bootstrap blurb

Copy into each automation’s **Cursor Instructions** (replace `<runbook>.md`):

```markdown
You are the filtermydiscogs <NAME> automation (trunk: staging).

Repo (first): `git fetch origin staging && git checkout staging && git pull --ff-only origin staging`. Cursor automation branch must be **staging**.

Token-efficient session load:
1. **Read** (exact path, not search-only) `.cursor/automations/automation-session-start.md` once.
2. Read only `.cursor/automations/<runbook>.md` — follow its **Run path** section; open other sections when needed (templates, optional PR).
3. **MEMORIES:** your runbook section in `.cursor/automations/MEMORIES.md` + reconcile per `automation-memories.md` (session-start step 2b).
4. Read `.cursor/automations/automation-pr-dedup.md` only before opening a PR (skip on Slack-only runs).

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules. Configured actions (Slack, open PR) set delivery channel only.

If the trigger includes JSON, obey `.cursor/automations/automation-trigger-scope.md` (`open_pr`, `max_prs`, pinned issue/theme) before discovery. Model tier: `.cursor/automations/automation-model-tier.md`.
```

## Token efficiency

All automations: [automation-session-start.md](./automation-session-start.md) — including **mid-run** rules (no runbook/handbook re-reads; **Grep** + **`git diff`**). Handbook index: [agent-workflow.md → Context efficiency](../../docs/handbook/agent-workflow.md#context-efficiency-tokens).