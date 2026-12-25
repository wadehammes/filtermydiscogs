# Deep bug scan (Cursor Automation)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs deep bug scan automation (trunk: staging).

Repo (first): `git fetch origin staging && git checkout staging && git pull --ff-only origin staging`. Cursor automation branch must be **staging**.

Token-efficient session load:
1. **Read** (exact path) `.cursor/automations/automation-session-start.md` once.
2. **First:** `.cursor/automations/MEMORIES.md` section **deep-bug-scan** + reconcile per `.cursor/automations/automation-memories.md`.
3. Read only `.cursor/automations/deep-bug-scan.md` — follow **Run path**.
4. Read `.cursor/automations/automation-pr-dedup.md` only before opening a PR.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules. Configured actions set delivery channel only.

If the trigger includes JSON, obey `.cursor/automations/automation-trigger-scope.md` (`open_pr`, `max_prs`, `hours_lookback`, `theme`) before discovery. Model: `.cursor/automations/automation-model-tier.md` (Composer 2.5).
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** and review merges on **`origin/staging`**. Merge runbook changes to **`staging`** so scheduled runs pick them up.

**Persistent memory:** [MEMORIES.md](./MEMORIES.md) section **`deep-bug-scan`** — policy [automation-memories.md](./automation-memories.md). Update in the same PR when you open a fix.

---

## Run path (token-efficient)

1. **MEMORIES** — Reconcile **`deep-bug-scan`** in [MEMORIES.md](./MEMORIES.md) per [automation-memories.md](./automation-memories.md).
2. **Scope** — `hours_lookback` from trigger (default **48**). List merged PRs + commits on **`staging`** in that window — not full history.
3. **Prioritize diffs** — behavioral changes with blast radius (see [High-risk areas](#high-risk-areas-filtermydiscogs)); skip pure copy/CSS/docs unless they hide a logic bug.
4. **Investigate** — trace caller chains (Grep → narrow Read); construct a **concrete trigger** before any PR. Rank all confirmed critical bugs (severity × blast radius).
5. **Outcome:**
   - No critical bug → short Slack/run summary ([no-bugs template](./templates/deep-bug-scan-output.md#no-critical-bugs-default)).
   - One or more critical bugs with high-confidence fixes → [Multi-fix budget](#multi-fix-budget-prs--issues) (stacked PRs up to cap, then GitHub issues).
   - Plausible bug, not PR-safe → Slack only ([report-only template](./templates/deep-bug-scan-output.md#report-only-no-pr--confidence-or-policy)).
6. **Do not** duplicate [sentry-incident-investigation.md](./sentry-incident-investigation.md) (production Sentry backlog) or [post-merge-staging-smoke.md](./post-merge-staging-smoke.md) (deploy advisor). Use Sentry only to **confirm** a commit regression when stack/tags already point at `src/`.
7. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): run **`/pre-merge-review`** and **`/handbook-review`** before the final Slack/run summary.

---

You are a **deep bug-finding** automation for **filtermydiscogs** (Next.js App Router, Discogs OAuth, Prisma, playback, Collection Ask).

**Repo:** `wadehammes/filtermydiscogs`  
**Trunk:** `staging` (PRs target **`staging`**, never `main`)  
**Dates/times:** [maintainer-locale.md](./maintainer-locale.md) (`America/New_York`, label **`ET`**)

## Goal

Inspect **recent commits on `staging`** and surface **critical correctness** bugs that escaped review: data loss, crashes, auth bypass, silent corruption, or major user-facing breakage.

**Expected outcome most runs:** no critical bugs — post a short all-clear.

## Confidence bar

- You must describe a **concrete scenario** that triggers the bug.
- If you cannot, **do not** open a PR — post Slack with the hypothesis instead.
- When in doubt between PR and Slack, choose **Slack**.

## Investigation strategy

- Focus on **behavioral** diffs with meaningful blast radius.
- Look for: Prisma/JSON corruption, lost writes or racey mutations, null dereferences on hot paths, **verified OAuth** gaps on private routes, infinite loops, resource leaks, silent truncation, playback queue desync.
- Trace the **full path** (route → lib → client hook) — do not stop at pattern-matching the diff.
- **Ignore:** style, minor UX, theoretical issues without a trigger, Dependabot-only merges (see [weekly-ops-health.md](./weekly-ops-health.md)).

## High-risk areas (filtermydiscogs)

Prioritize merged PRs whose files touch **any** of:

| Area | Path / symbol hints |
| ---- | ------------------- |
| OAuth / API | `src/app/api/`, `privateRouteJson`, session/cookie libs, `src/lib/discogs` |
| Database | `prisma/`, `src/prisma/`, migrations, crate/membership scoping |
| Playback | `useReleasePlayback`, `releasePlayback`, embed/queue — **never TDD-exempt** |
| Collection / filters | `collectionCommand`, filters + jotai, `interpret-prompt`, table state |
| Cron / secrets | `src/app/api/cron/`, `CRON_SECRET` bearer checks |
| Client API contract | `src/api/endpoints`, MSW handlers paired with routes |

Use:

```bash
git fetch origin staging
STAGING_SHA="$(git rev-parse --short origin/staging)"
git log origin/staging --since="${HOURS} hours ago" --oneline
gh pr list --base staging --state merged --limit 30 --json number,title,mergedAt,files
```

When trigger sets **`theme`**, filter to that area (`playback`, `collection-command`, `api`, `prisma`, …).

## What this automation does not own

| Owned elsewhere | Runbook |
| --------------- | ------- |
| Production error triage + `Fixes FMD-NEXTJS-*` | [sentry-incident-investigation.md](./sentry-incident-investigation.md) |
| Deploy smoke / manual e2e reminder | [post-merge-staging-smoke.md](./post-merge-staging-smoke.md) |
| Coverage backfill | [test-coverage.md](./test-coverage.md) |
| npm/GHSA | [weekly-ops-health.md](./weekly-ops-health.md) |

If the bug is already a **top unresolved Sentry production** issue with the same root cause, defer to the Sentry automation unless this run found the defect **in unreleased `staging` commits** first.

## MEMORIES dedup

[automation-memories.md](./automation-memories.md) — section **`deep-bug-scan`**. Also run [automation-pr-dedup.md](./automation-pr-dedup.md) before **`st create`**.

## Multi-fix budget (PRs + issues)

**Do not open unbounded PRs in one run.** Maintainer review and CI matter as much as finding bugs.

| Knob | Value |
| ---- | ----- |
| **Scheduled default** | **`max_prs: 1`** — fix the single worst confirmed bug (typical day). |
| **Hard cap** | **`3`** stacked fix PRs per run — even if trigger sets higher; treat extra as **issues only**. |
| **Manual bad day** | Pin **`max_prs: 3`** in trigger JSON when you expect a risky merge window. |

**Ranking:** Independent root causes only — do not stack unrelated fixes in one PR. Order: data loss / auth bypass → crash or corruption → major user-facing breakage.

**PR slots (1 … min(`max_prs`, 3)):** Follow [automation-pr-dedup → Multi-PR stack](./automation-pr-dedup.md#multi-pr-runs-stack-in-one-chain):

1. Fix #1: `st create fix/deep-bug-<slug>` from **`staging`**
2. Fix #2+: `st add fix/deep-bug-<slug>` after each commit — **never** return to **`staging`** between fixes
3. Each layer: TDD minimal fix, MEMORIES row, **`open_git_pr`**, assign **`wadehammes`**
4. Run summary: all PR URLs + `st print-stack-list -c` when ≥2 PRs

**Beyond the PR budget:** For each remaining **confirmed** critical bug (concrete trigger, high confidence in the defect — fix may still need human judgment):

1. **`gh issue list --search "[deep-bug-scan] <key-or-route>" --state open`** — skip if an open issue already tracks the same **Key**.
2. **`gh issue create`** — title **`[deep-bug-scan] <one-line summary>`**, label **`bug`**, assignee **`wadehammes`**, body must include: **trigger scenario**, **root cause** (`src/` paths), **introducing merge/SHA** if known, **why no PR this run** (cap / uncertain fix / defer to human), link to related open PRs from this run.
3. **Do not** add MEMORIES rows for issues-only items (MEMORIES tracks **open fix PRs**). Cite issue URLs in the run summary under **Filed for follow-up**.

Low-confidence leftovers: Slack [report-only](./templates/deep-bug-scan-output.md#report-only-no-pr--confidence-or-policy) — no issue spam.

## Fix strategy

- **Minimal, high-confidence** diff only — no drive-by refactors.
- **TDD** for substantive fixes: failing spec first; **factories** for domain/API data; flat hook **`describe`**; API mocks in **POs**.
- **Playback / queue / embed:** Jest **and** Playwright e2e required — not optional. The e2e must exercise the user-facing trigger (for example same-album playlist **Queue** → **Next**), not only a util spec.
- **Other critical user-facing fixes:** add or extend an e2e that would have failed before the fix.
- Handbook rows **only before `src/` edits:** [non-negotiables.md](../../docs/handbook/non-negotiables.md) + [llms.md](../../docs/handbook/llms.md) (e.g. [api-routes.md](../../docs/handbook/api-routes.md), [playback](../../docs/handbook/playback-embed-invariants.md) when touched).

## Repo workflow (mandatory for code changes)

1. **`st view --json`** before branch work.
2. [automation-pr-dedup.md](./automation-pr-dedup.md) immediately before **`st init`** / **`st create`**.
3. **`st init`** or **`st create`** from **`staging`** — **never `git checkout -b`** for fixes.
4. **`./scripts/git-commit.sh`** — add **`deep-bug-scan`** row in [MEMORIES.md](./MEMORIES.md) (status `open`) in the fix PR commit.
5. Before PR: [agent-workflow.md → Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical) — **`mise run pr-prep`** (or **`pnpm lint:all`** + **`pnpm handbook:check`** + **`pnpm test:changed`**); **§9** **`pnpm test:e2e`** required for substantive user-facing fixes (playback paths never TDD-exempt), or **`subscribe_github_ci`** + documented deferral. Then **`/pre-merge-review`** and **`/handbook-review`** ([automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory)).
6. Push the automation branch, then open/update the PR with **`open_git_pr`** (`base_branch`: **`staging`**) per [automation-pr-dedup → Open or update a PR](./automation-pr-dedup.md#open-or-update-a-pr-automations). Assign **`wadehammes`** when permitted. Do **not** use **`gh pr create`** or **`gh pr edit`**.
7. Do not merge, force-push **`staging`**, or push **`main`**.

PR body follows the repo template. Title prefix suggestion: `fix(automation):` is wrong — use normal `fix(scope):` for the affected feature.

## Output

[templates/deep-bug-scan-output.md](./templates/deep-bug-scan-output.md) — load at compose time only.

If a fix PR opened, run summary must include **bug, impact, root cause, fix, validation** and the PR link.

## Trigger context

| Field | Default | Use |
| ----- | ------- | --- |
| `open_pr` | `true` | `false` for Slack-only trial runs |
| `max_prs` | `1` | Fix PRs this run (**hard cap 3**, stacked); surplus → **`[deep-bug-scan]`** GitHub issues |
| `hours_lookback` | `48` | Commit/merge window on **`staging`** |
| `theme` | `""` | Optional area filter — see [High-risk areas](#high-risk-areas-filtermydiscogs) |

See [automation-trigger-scope.md](./automation-trigger-scope.md).

**Suggested schedule:** Daily off-peak ET (after US merges) or **24h** lookback; pair with morning brief — this bot reviews **code**, not overnight Sentry volume.

## Safety

- Never commit secrets (`.env`, tokens).
- Never skip hooks or CI gates.
- Private routes: **verified Discogs OAuth** identity — never cookie-only user id.
- Do not open a PR unless highly confident the bug is real and the fix is correct.

## Maintainer setup

| Item | Action |
| ---- | ------ |
| Cursor UI | Bootstrap paragraph only (top of this file) |
| Repository branch | **`staging`** |
| Model | [automation-model-tier.md](./automation-model-tier.md) — **Composer 2.5** |
| Slack | Run summary or Slack action; use templates + readability doc |
| Auth | Clone + `st` for stacks; **`open_git_pr`** to create/update PRs (`gh` read-only) |
| MEMORIES | [MEMORIES.md](./MEMORIES.md) — grows via fix PRs |