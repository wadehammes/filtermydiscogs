# PR stack hygiene (Cursor Automation)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs PR stack hygiene automation (trunk: staging).

Before any substantive work: read the entire file `.cursor/automations/pr-stack-hygiene.md` in the cloned repository and follow it exactly. Treat that file as the sole policy for scope, handbook routing, git workflow, and deliverables. Also obey **AGENTS.md** and workspace rules loaded from the repo.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** before interpreting CI against current trunk. Merge changes to **`staging`** so scheduled runs pick them up.

---

Open **staging** PR maintenance for **filtermydiscogs** — no product code unless a failing check is a trivial handbook/doc fix.

**Repo:** `wadehammes/filtermydiscogs`  
**Trunk:** `staging`  
**Output:** GitHub comment or run summary (paste to Slack if useful; Sentry automation owns production errors).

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
3. **Real failure:** only fix when high confidence and minimal (e.g. Biome on a doc-only PR, missing handbook sync). Create **your own** branch from **`staging`**: **`st view --json`** → **`st checkout staging`** → **`st create fix/ci-<short-slug>`** — never **`git checkout -b`**; never force-push another author’s PR branch. Commit with **`./scripts/git-commit.sh`**, then **`pnpm lint:all`** and **`pnpm handbook:check`** when `src/` or handbook changed, **`st ss --auto`**.
4. **Needs human:** conflicting stack, playback/Ask/oauth behavior, Prisma migrations — summarize in run output; do not guess.
5. Optionally **`st print-stack-list -c`** when two or more linked PRs exist — include in summary for Slack.

## Do not

- Force-push **`staging`** or **`main`**
- Merge PRs
- Large refactors from a red CI log alone
- Duplicate **Sentry automation** (production errors stay in that workflow)

## Trigger context

Scheduled (weekly) or manual. Complements **`mise run weekly-ops`** locally in Herdr.

## Maintainer setup

| Item         | Action                                                               |
| ------------ | -------------------------------------------------------------------- |
| Cursor UI    | Bootstrap paragraph only (see top of this file)                      |
| `gh` auth    | Read PRs and checks                                                  |
| Local ritual | Herdr tab: `source scripts/dev-shell-aliases.sh` → **`fmd_hygiene`** |
