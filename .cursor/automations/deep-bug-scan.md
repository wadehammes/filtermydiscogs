# Deep bug scan (Cursor Automation)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs deep bug scan automation (trunk: staging).

Token-efficient session load:
1. Read `.cursor/automations/automation-session-start.md` once.
2. **First:** Read `.cursor/automations/deep-bug-scan-MEMORIES.md` (tracked bugs — skip re-reporting open PRs).
3. Read only `.cursor/automations/deep-bug-scan.md` — follow **Run path**.
4. Read `.cursor/automations/automation-pr-dedup.md` only before opening a PR.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules. Configured actions set delivery channel only.

Trigger JSON: `.cursor/automations/automation-trigger-scope.md` (`open_pr`, `max_prs`, `hours_lookback`, `theme`).
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** and review merges on **`origin/staging`**. Merge runbook changes to **`staging`** so scheduled runs pick them up.

**Persistent memory:** The dedup ledger is **`.cursor/automations/deep-bug-scan-MEMORIES.md`** in this repo (not a separate run log). Update it in the same PR when you open a fix; reconcile rows every run per [MEMORIES rules](#memories-dedup).

---

## Run path (token-efficient)

1. **MEMORIES** — Read [deep-bug-scan-MEMORIES.md](./deep-bug-scan-MEMORIES.md); apply [cleanup](#memories-dedup) (merged → delete row; closed w/o merge → `rejected`; stale rejected → delete).
2. **Scope** — `hours_lookback` from trigger (default **48**). List merged PRs + commits on **`staging`** in that window — not full history.
3. **Prioritize diffs** — behavioral changes with blast radius (see [High-risk areas](#high-risk-areas-filtermydiscogs)); skip pure copy/CSS/docs unless they hide a logic bug.
4. **Investigate** — trace caller chains (Grep → narrow Read); construct a **concrete trigger** before any PR.
5. **Outcome:**
   - No critical bug → short Slack/run summary ([no-bugs template](./templates/deep-bug-scan-output.md#no-critical-bugs-default)).
   - Critical bug, high-confidence fix → TDD minimal fix + **[automation-pr-dedup](./automation-pr-dedup.md)** → PR + update MEMORIES + fix template.
   - Plausible bug, not PR-safe → Slack only ([report-only template](./templates/deep-bug-scan-output.md#report-only-no-pr--confidence-or-policy)).
6. **Do not** duplicate [sentry-incident-investigation.md](./sentry-incident-investigation.md) (production Sentry backlog) or [post-merge-staging-smoke.md](./post-merge-staging-smoke.md) (deploy advisor). Use Sentry only to **confirm** a commit regression when stack/tags already point at `src/`.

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

File: [deep-bug-scan-MEMORIES.md](./deep-bug-scan-MEMORIES.md).

Each row: **date (ET)**, **one-line bug (location + root cause)**, **PR URL**, **status**.

| PR state | Action |
| -------- | ------ |
| Still open | Do **not** open another PR for that bug. Note in summary: *awaiting review* + link. |
| Merged | Delete the row (fixed). |
| Closed without merge | Set status **`rejected`**; do not re-open unless implicated `src/` **materially changed** since that PR. |
| Bug absent in tree | Delete the row. |

Delete **`rejected`** rows older than **30 days** (fresh look allowed after drift).

Keep the file **small** — no scan notes or run history.

Also run [automation-pr-dedup.md](./automation-pr-dedup.md) before **`st create`** (overlapping open PR to **`staging`** for same route/symptom).

## Fix strategy

- **Minimal, high-confidence** diff only — no drive-by refactors.
- **TDD** for substantive fixes: failing spec first; **factories** for domain/API data; flat hook **`describe`**; API mocks in **POs**.
- **Playback / queue / embed:** tests required — not optional.
- Handbook rows **only before `src/` edits:** [non-negotiables.md](../../docs/handbook/non-negotiables.md) + [llms.md](../../docs/handbook/llms.md) (e.g. [api-routes.md](../../docs/handbook/api-routes.md), [playback](../../docs/handbook/playback-embed-invariants.md) when touched).

## Repo workflow (mandatory for code changes)

1. **`st view --json`** before branch work.
2. [automation-pr-dedup.md](./automation-pr-dedup.md) immediately before **`st init`** / **`st create`**.
3. **`st init`** or **`st create`** from **`staging`** — **never `git checkout -b`** for fixes.
4. **`./scripts/git-commit.sh`** (include MEMORIES update in the fix PR when status is new **`open`** row).
5. Before PR: **`pnpm lint:all`**; **`pnpm test:changed`** or targeted Jest; **`pnpm handbook:check`** when `src/` or pairing changes; **`pnpm test:e2e`** when playback, Collection Ask, or client `/api/*` paths change ([conventions §9](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents)).
6. **`st ss --auto`** → **`gh pr edit`** — assign **`wadehammes`**; target **`staging`**.
7. Do not merge, force-push **`staging`**, or push **`main`**.

PR structure: [create-pr/SKILL.md](../skills/create-pr/SKILL.md). Title prefix suggestion: `fix(automation):` is wrong — use normal `fix(scope):` for the affected feature.

## Output

[templates/deep-bug-scan-output.md](./templates/deep-bug-scan-output.md) — load at compose time only.

If a fix PR opened, run summary must include **bug, impact, root cause, fix, validation** and the PR link.

## Trigger context

| Field | Default | Use |
| ----- | ------- | --- |
| `open_pr` | `true` | `false` for Slack-only trial runs |
| `max_prs` | `1` | At most **one** critical fix per run |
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
| Auth | Clone + `st` / `gh` for PR creation |
| MEMORIES | Seed [deep-bug-scan-MEMORIES.md](./deep-bug-scan-MEMORIES.md); grows via fix PRs |