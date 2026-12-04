# PR stack hygiene (Cursor Automation)

Open **staging** PR maintenance for **filtermydiscogs** — no product code unless a failing check is a trivial handbook/doc fix.

**Repo:** `wadehammes/filtermydiscogs`  
**Trunk:** `staging`  
**Output:** GitHub comment or run summary (paste to Slack if useful; Sentry automation owns production errors).

## Goal

Keep stacked PRs merge-ready: surface failing CI, stale draft stacks, and obvious fix paths without rewriting features.

## Process

1. **`bash scripts/pr-hygiene.sh`** — list open PRs → **`staging`** with check rollup; exit 1 if any failed.
2. For each **FAIL** PR:
   - **`gh pr checks <number>`** and **`gh run view`** for the failed job log excerpt (first root cause, not full log).
   - Classify: **flake**, **needs rebase** (`st sync` on author branch), **real failure** (needs code), **infra** (rate limit, cache).
3. **Real failure:** only fix when high confidence and minimal (e.g. Biome on a doc-only PR, missing handbook sync). Use **`st view --json`**, **`st add`**, **`./scripts/git-commit.sh`**, **`pnpm lint:all`**, **`st ss --auto`**.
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
| `gh` auth    | Read PRs and checks                                                  |
| Local ritual | Herdr tab: `source scripts/dev-shell-aliases.sh` → **`fmd_hygiene`** |
