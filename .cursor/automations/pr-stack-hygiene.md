# PR stack hygiene (Cursor Automation)

## Maintainer — Cursor UI (set once)

**Source of truth:** this file on branch **`staging`**. Change policy in git only — **do not** update the Cursor **Instructions** field when this file changes.

**Instructions** (paste once when creating the automation):

```markdown
Before any substantive work: read the entire file `.cursor/automations/pr-stack-hygiene.md` in the cloned repository and follow it exactly. Obey repo workspace rules. Configured actions (Slack, open PR, etc.) set delivery channel only.
```

| Edit in git | Edit in Cursor UI |
| ----------- | ----------------- |
| This runbook + linked files under `.cursor/automations/` | Repo, branch **`staging`**, schedule, tools/actions — not the paragraph above |

Cron runs should **`git fetch origin staging`** before interpreting CI against current trunk. Merge changes to **`staging`** so scheduled runs pick them up.

---

## Before you start

Follow [automation-session-start.md](./automation-session-start.md) (checkout **`staging`**, load order), then **Run path** below.

---

## Run path (token-efficient)

1. `bash scripts/pr-hygiene.sh` — use rollup; drill into **FAIL** PRs only (`gh pr checks`, log excerpt).
2. **Process** steps 2–6 — classify; fix only **real failure** + high confidence.
3. **automation-pr-dedup** before `st create fix/ci-*`.
4. **Output template** — when writing the run summary.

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
3. **Real failure:** only fix when high confidence and minimal (e.g. Biome on a doc-only PR, missing handbook sync). **[Check open PRs](./automation-pr-dedup.md)** for the same CI/handbook fix — comment on an existing PR or defer instead of duplicating. Create **your own** branch from **`staging`** only when no overlap: **`st view --json`** → **`st checkout staging`** → **`st create fix/ci-<short-slug>`** — never **`git checkout -b`**; never force-push another author’s PR branch. Commit with **`./scripts/git-commit.sh`**, then **`pnpm lint:all`** and **`pnpm handbook:check`** when `src/` or handbook changed, **`st ss --auto`**.
4. **Needs human:** conflicting stack, playback/Ask/oauth behavior, Prisma migrations — summarize in run output; do not guess.
5. Optionally **`st print-stack-list -c`** when two or more linked PRs exist — include in summary for Slack.
6. **Stale stack / draft nudge** (Slack bullets only — no fixes):
   - **`gh pr list --base staging --state open --json number,title,isDraft,updatedAt,reviewDecision`**
   - Flag **stale** when `updatedAt` is older than **14 days** (display age in ET).
   - Flag **long-lived drafts** when `isDraft` and older than **30 days**.
   - Flag **approved but open** when `reviewDecision` is `APPROVED` and older than **7 days**.
   - Cap at **5** bullets; link each `#n` to the PR URL.

## Run summary (required)

End with a short block (GitHub comment or Slack):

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
| Cursor UI    | One-line Instructions only (see **Maintainer — Cursor UI**); set once |
| Schedule     | Weekly or manual — **America/New_York** ([maintainer-locale.md](./maintainer-locale.md)) |
| `gh` auth    | Read PRs and checks                                                  |
| Local ritual | Herdr tab: `source scripts/dev-shell-aliases.sh` → **`fmd_hygiene`** |
