# PR stack hygiene (Cursor Automation)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs PR stack hygiene automation (trunk: staging).

Token-efficient session load:
1. Read `.cursor/automations/automation-session-start.md` once.
2. Read only `.cursor/automations/pr-stack-hygiene.md` — follow **Run path**.
3. Read `.cursor/automations/automation-pr-dedup.md` only before opening a CI-fix PR.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules. Configured actions set delivery channel only.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** before interpreting CI against current trunk. Merge changes to **`staging`** so scheduled runs pick them up.

---

## Run path (token-efficient)

1. **MEMORIES** — Reconcile **`pr-stack-hygiene`** ([MEMORIES.md](./MEMORIES.md), [automation-memories.md](./automation-memories.md)).
2. `bash scripts/pr-hygiene.sh` — use rollup; drill into **FAIL** PRs only (`gh pr checks`, log excerpt).
3. **Process** steps 2–6 — classify; fix only **real failure** + high confidence.
4. **automation-pr-dedup** before `st create fix/ci-*`; MEMORIES row (**Key** = `ci:<slug>`) when opening a CI/handbook fix PR.
5. **Output template** — when writing the run summary.
6. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): run **`/pre-merge-review`** and **`/handbook-review`** before finishing.

---

Open **staging** PR maintenance for **filtermydiscogs** — no product code unless a failing check is a trivial handbook/doc fix.

**Repo:** `wadehammes/filtermydiscogs`  
**Trunk:** `staging`  
**Output:** GitHub comment or run summary (paste to Slack if useful; Sentry automation owns production errors).

**Dates/times in summaries:** [maintainer-locale.md](./maintainer-locale.md) (`America/New_York`, label **`ET`**).

## Goal

Keep stacked PRs merge-ready: surface failing CI, stale draft stacks, and obvious fix paths without rewriting features.

## Handbook (source of truth)

For any code or handbook edit on a fix branch:

1. **`docs/handbook/non-negotiables.md`**
2. **`docs/handbook/llms.md`** — only rows for touched areas
3. **`st`** stacked workflow: [platform.md → Stacked pull requests](../../docs/handbook/platform.md#stacked-pull-requests-st), [stacked-prs skill](../../.cursor/skills/stacked-prs/SKILL.md)

## Process

1. **`bash scripts/pr-hygiene.sh`** — list open PRs → **`staging`** with check rollup; exit 1 if any failed.
2. For each **FAIL** PR:
   - **`gh pr checks <number>`** and **`gh run view`** for the failed job log excerpt (first root cause, not full log).
   - Classify: **flake**, **needs rebase** (`st sync` on author branch), **real failure** (needs code), **infra** (rate limit, cache).
3. **Real failure:** only fix when high confidence and minimal (e.g. Biome on a doc-only PR, missing handbook sync). **[Check open PRs](./automation-pr-dedup.md)** for the same CI/handbook fix — comment on an existing PR or defer instead of duplicating. Create **your own** branch from **`staging`** only when no overlap: **`st view --json`** → **`st checkout staging`** → **`st create fix/ci-<short-slug>`** — never **`git checkout -b`**; never force-push another author’s PR branch. Commit with **`./scripts/git-commit.sh`**, then [agent-workflow.md → Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical) (**`mise run pr-prep`** when `src/`, test infra, or handbook changed; **§9** **`pnpm test:e2e`** when substantive, or **`subscribe_github_ci`** + documented deferral). Push and **`open_git_pr`** ([automation-pr-dedup](./automation-pr-dedup.md#open-or-update-a-pr-automations)).
4. **Needs human:** conflicting stack, playback/Ask/oauth behavior, Prisma migrations — summarize in run output; do not guess.
5. Optionally **`st print-stack-list -c`** when two or more linked PRs exist — include in summary for Slack.
6. **Stale stack / draft nudge** (Slack bullets only — no fixes):
   - **`gh pr list --base staging --state open --json number,title,isDraft,updatedAt,reviewDecision`**
   - Flag **stale** when `updatedAt` is older than **14 days** (display age in ET).
   - Flag **long-lived drafts** when `isDraft` and older than **30 days**.
   - Flag **approved but open** when `reviewDecision` is `APPROVED` and older than **7 days**.
   - Cap at **5** bullets; link each `#n` to the PR URL.

## Run summary (required)

When posting to Slack, follow [automation-slack-readability.md](./automation-slack-readability.md). End with a short block (GitHub comment or Slack):

```
*PR stack hygiene* — {date ET}
• CI FAIL: {#n list or none}
• Fix PR opened: {url or none}
• Stale / drafts / approved: {bullets from step 6 or “none”}
```

## Do not

- Force-push **`staging`** or **`main`**
- Merge PRs
- Large refactors from a red CI log alone
- Duplicate **Sentry automation** (production errors stay in that workflow)

## Trigger context

Scheduled (weekly) or manual — off-peak **ET** ([maintainer-locale.md](./maintainer-locale.md)). Complements **`mise run weekly-ops`** locally in Herdr.

## Maintainer setup

| Item         | Action                                                               |
| ------------ | -------------------------------------------------------------------- |
| Cursor UI    | Bootstrap paragraph only (see top of this file)                      |
| Schedule     | Weekly or manual — **America/New_York** ([maintainer-locale.md](./maintainer-locale.md)) |
| `gh` auth    | Read PRs and checks                                                  |
| Local ritual | Herdr tab: `source scripts/dev-shell-aliases.sh` → **`fmd_hygiene`** |
