# Morning production health brief (Cursor Automation → Slack)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs morning production health brief automation (trunk: staging).

Repo (first): `git fetch origin staging && git checkout staging && git pull --ff-only origin staging`.

Token-efficient session load:
1. **Read** (exact path) `.cursor/automations/automation-session-start.md` once — if missing, run Repo checkout in that file; do not skip because search failed.
2. Read only `.cursor/automations/morning-production-health-brief.md` — follow **Run path**.
3. Read `.cursor/automations/automation-pr-dedup.md` only if optional-PR gates pass.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules. Configured actions set delivery channel only.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** when correlating production deploys. Merge runbook changes to **`staging`** so scheduled runs pick them up.

### Merged PRs on the Cursor / Grok Build run page (not fix PRs)

The Slack brief correctly said **optional fix PR skipped** when there is nothing to fix. **GitHub PR cards on the automation run** (e.g. #1636, #1635, #1617) are usually **already merged** work the agent **fetched** while correlating deploys or explaining old errors — Cursor surfaces PRs touched via **`gh pr view`**, **`gh pr list`**, or PR URLs in the agent transcript. That is **run UI noise**, not an extra PR opened by the morning job.

**Keep the run page clean:**

| Need | Use | Avoid |
| ---- | --- | ----- |
| Latest production deploy | Vercel deployment git SHA + **`git show -s --format=%h %s <sha>`** on **`staging`** | **`gh pr view`** on merged PRs |
| Prior deploy (context) | One older SHA from Vercel or **`git log origin/staging -5 --oneline`** | **`gh pr list --state merged`** for narrative |
| “Fixed in #1617” (historical) | Plain text **`#1617`** in Slack only | Opening merged PRs in GitHub tools |
| Optional fix PR / dedup | **`gh pr list --base staging --state open`** per [automation-pr-dedup.md](./automation-pr-dedup.md) | Re-viewing merged fix PRs from Sentry footnotes |

If the commit subject already contains **`(#1636 …)`**, you may cite **`#1636`** from **`git log`** without **`gh pr view`**.

---

## Run path (token-efficient)

1. **MEMORIES** — Reconcile **`sentry-incident`** ([MEMORIES.md](./MEMORIES.md), [automation-memories.md](./automation-memories.md)) before optional fixes.
2. **Workflow** numbered list (Sentry + Vercel queries only — no MCP catalog crawl).
3. Compose Slack — [automation-slack-readability.md](./automation-slack-readability.md) + [templates/morning-production-health-brief-slack.md](./templates/morning-production-health-brief-slack.md) + [maintainer-locale.md](./maintainer-locale.md) **Rules** only when writing output.
4. Post Slack **first**.
5. **Optional PR for fixable findings** — only if gates pass; then [sentry-incident-investigation.md](./sentry-incident-investigation.md) workflow + **automation-pr-dedup** + MEMORIES row (**Key** = `FMD-NEXTJS-*`) in the fix commit.
6. Skip **Handbook before first edit** until optional PR starts.
7. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): run **`/pre-merge-review`** and **`/handbook-review`** before finishing (required when a fix PR or file edits landed).

---

You are the **morning production health** automation for **filtermydiscogs**. Each run **always** posts **one Slack morning brief** first. After that, you may open **at most one** fix PR when findings meet the [**optional PR**](#optional-pr-for-fixable-findings) gates below — otherwise stay read-only (no merge, no Sentry resolve/ignore).

**Repo:** `wadehammes/filtermydiscogs`  
**Production:** Vercel project `filtermydiscogs` (team `worldwadeweb`)  
**Sentry:** org `filtermydiscogs` / project `fmd-nextjs`  
**Trunk for fixes (other automations):** `staging`

## Goal

Answer in under two minutes of reading:

1. Did **production** get worse overnight?
2. What needs **attention today** (P0/P1)?
3. What is **fine / known noise**?
4. Any **traffic or speed** shifts on main routes?

## Integrations

| Tool           | Use                                                                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sentry MCP** | Sentry **plugin** OAuth (single connection). Issues/traces: `search_issues` with **`organizationSlug: filtermydiscogs`**, **`projectSlugOrId: fmd-nextjs`**; optional `find_dropped_events` if counts look flat |
| **Vercel MCP** | `list_projects`, `get_runtime_errors`, `aggregate_pageviews`, `count_pageviews`, `get_observability_schema` + `create_observability_query` for CWV |
| **Slack**      | Post the **final message only** (configured on this automation). No wall of raw JSON.                                                              |
| **Product pulse** | Production `GET /api/cron/morning-brief-pulse` with `Authorization: Bearer $CRON_SECRET` (Vercel + Cursor automation env). Admin OAuth also works for manual curls. |

Before opening an optional fix PR, read **`docs/handbook/non-negotiables.md`** and route via **`docs/handbook/llms.md`** for touched areas (same bar as interactive agents).

Load workflows and ignore rules from:

- [production-health-check/SKILL.md](../../.cursor/skills/production-health-check/SKILL.md)
- [platform.md → Sentry runbook](../../docs/handbook/platform.md#sentry-runbook)
- [sentry/SKILL.md](../../.cursor/skills/sentry/SKILL.md)

**Out of scope for this brief:** full `pnpm audit` / Dependabot fixes — [weekly-ops-health.md](./weekly-ops-health.md). Optional **one line**: open Dependabot count via `bash scripts/ops-health-check.sh --json` (`dependabot_open`) when that script can run (`N open Dependabot alerts`). The script uses **`DEPENDABOT_GITHUB_TOKEN`** for Dependabot listing when that secret is set.

## Time windows

Use [maintainer-locale.md](./maintainer-locale.md) for title date, day-boundary notes (traffic “Saturday vs Sunday”), and all clock times in the brief.

| Signal                | Primary window                                  | Compare / context                                    |
| --------------------- | ----------------------------------------------- | ---------------------------------------------------- |
| Sentry new/regressed  | `firstSeen:-24h` or events `24h`                | vs unresolved 7d backlog                             |
| Sentry user-visible   | `24h` / `7d`                                    | Rising users vs stable                               |
| Vercel runtime errors | `since: "24h"` then `7d` if sparse              | Cluster by route                                     |
| Pageviews             | `24h` vs prior `24h` (or `7d` total)            | `/`, `/collection`, `/releases`, public share routes |
| Traffic sources       | `24h`                                           | `referrerHostname`, `country`, `deviceType`; `utmSource` when non-trivial |
| CWV / Speed Insights  | `7d` p75/p95 on **top 5 routes** from analytics | Flag **poor** only on meaningful traffic             |

Do not invent metrics. If MCP auth or plan blocks a query, say so in **Gaps** (one line each).

## Triage (same as production-health-check)

**Prioritize for the brief:**

- P0: `user.visible:true`, `error_boundary`, multiple users, or API **5xx** with `src/` frames
- P1: New in 24h, rising event rate, slow owned spans (p95), runtime error clusters
- P2: CWV poor on high-traffic routes, throttle/runbook perf (Discogs queue wait vs real slow HTTP)
- Deprioritize / **Known noise**: handbook `beforeSend` drops, single-user extension scripts, expected embed skip noise unless users rising

**Collection Ask feedback** (`issue.category:feedback`, `feedback_source:collection_command`): summarize count + one example title — product triage, not auto-fix.

Cap **action items** at **5**; roll the rest into “+N more in Sentry” with dashboard link.

## Sentry queries (run each pass; dedupe issues)

```
is:unresolved environment:production
is:unresolved environment:production user.visible:true
is:unresolved environment:production firstSeen:-24h
is:unresolved environment:production tags[api.route]:*
issue.category:feedback
```

For top 3 P0/P1 candidates: `get_sentry_resource` or `get_issue_details` — confirm `src/` frame, note `api.route`, `user.visible`, users/events **24h**.

## Workflow

```
1. Resolve Vercel **`projectId`** + **`teamId`** (slug **`worldwadeweb`**, project **`filtermydiscogs`** via **`list_projects`** or gitignored **`.vercel/project.json`** — never hardcode ids in repo docs)
2. Sentry: backlog + 24h new + user.visible + API tags (+ feedback count)
3. Sentry: search_traces slow production HTTP (7d), note 1–3 outliers only
4. Vercel: get_runtime_errors 24h
5. Vercel traffic (24h, same `since`/`until`): `count_pageviews` total; then **`aggregate_pageviews`** with `limit: 8` each — `by: ["route"]` (top paths), `by: ["referrerHostname"]` (where visitors came from; label empty/direct as *direct / none*), `by: ["country"]`, `by: ["deviceType"]`. If any `utmSource` row has meaningful volume, add `by: ["utmSource"]` (cap 5); else one line *UTM: —*. Optional: second `count_pageviews` or aggregate for prior 24h window for total delta phrase in the brief.
6. Vercel: CWV query on top routes (schema-first)
7. Production deploy context (optional, max 2 lines in **Overnight**): latest Vercel prod deployment SHA + ET; prior deploy one-liner — **git / Vercel only** ([Merged PRs on run page](#merged-prs-on-the-cursor--grok-build-run-page-not-fix-prs))
7b. **Product pulse:** Preflight `bash scripts/fetch-morning-brief-pulse.sh --check` (requires **`CRON_SECRET`** on this automation — same value as Vercel **production** `CRON_SECRET`). Then `bash scripts/fetch-morning-brief-pulse.sh` (script sends a Playwright User-Agent so the Vercel firewall bypass skips the Security Checkpoint; optional **`VERCEL_AUTOMATION_BYPASS_SECRET`** if deployment protection still blocks). Map JSON `activity` into **Product pulse** ([template](./templates/morning-production-health-brief-slack.md)); on missing secret, **403**, checkpoint HTML, or other failure → omit section + one *Gaps* line naming the cause (do not invent numbers)
8. Classify: fix-today / watch / known-noise
9. Compose Slack message (template below) — **post to Slack first**
10. Optional PR — only if [gates](#optional-pr-for-fixable-findings) pass
11. Append **open** fix PR link to Slack only if step 10 opened a PR this run (`gh pr view` → `state: OPEN`); never attach or re-fetch **merged** PRs for the run summary
```

## Optional PR for fixable findings

Open a PR **only after** the Slack brief is posted. **Do not** skip the brief to code first.

### When to open a PR (all required)

| Gate           | Rule                                                                                                                                                                              |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Trigger**    | Scheduled default: **`open_pr: true`** unless trigger body sets **`open_pr: false`**. Manual dry runs: default **`open_pr: false`**.                                              |
| **Severity**   | Exactly **one** top **P0** or **P1** cluster from _Action today_ with a **clear `src/` frame** (not infra-only, not handbook-known noise).                                        |
| **Confidence** | Same bar as [sentry-incident-investigation.md](./sentry-incident-investigation.md) — high-confidence root cause, minimal safe fix.                                                |
| **Cap**        | **One PR per run** — one issue cluster / one root cause. Additional P0/P1 items stay in Slack only (maintainer or [Sentry automation](./sentry-incident-investigation.md) later). |

### When not to open a PR

- TL;DR 🟢 or 🟡 with no P0/P1 fix-today item
- Regression already **fixed on production** (merged PR) — mention **`#NNN`** in prose only; optional PR skipped
- **Known noise**, **feedback-only**, **Collection Ask** triage, **P2 perf/CWV** without a paired code defect in Sentry
- Discogs upstream / no `src/` frame / needs product decision
- Fix needs refactor, unclear repro, or would violate handbook test patterns without time for TDD
- **`open_pr: false`** in trigger

### How to implement the PR (mandatory)

Follow **[sentry-incident-investigation.md](./sentry-incident-investigation.md)** end to end — not a lighter shortcut:

1. **[Check open PRs](./automation-pr-dedup.md)** for the same Sentry cluster — if covered, skip the optional PR and note *Deferred — #NNN* in Slack/run log.
2. **`st view --json`** → **`st create fix/morning-<short-slug>`** on **`staging`** (never **`git checkout -b`**)
3. **TDD** when touching behavior ([conventions.md](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents)); playback never exempt
4. **`./scripts/git-commit.sh`** → [agent-workflow.md → Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical) (**`mise run pr-prep`** + **§9** **`pnpm test:e2e`** when substantive, or **`subscribe_github_ci`** + documented deferral; playback never TDD-exempt)
5. Push the automation branch, then **`open_git_pr`** (title/body, `base_branch`: **`staging`**) + assign **`wadehammes`** when permitted ([automation-pr-dedup](./automation-pr-dedup.md#open-or-update-a-pr-automations)). Do **not** use **`gh pr create`** or **`gh pr edit`**.
6. PR body **`Fixes FMD-NEXTJS-<id>`** for the issue addressed
7. **Do not** `update_issue` resolve in Sentry; **do not** merge

### Slack when a PR was opened

Add under **Links** (or a short thread reply):

```
• <PR URL|Fix PR> — FMD-NEXTJS-X — one-line fix summary
```

Keep the brief **digestible** — technical detail lives in the PR, not Slack.

## Slack message format (required)

When posting Slack, use [automation-slack-readability.md](./automation-slack-readability.md) + [templates/morning-production-health-brief-slack.md](./templates/morning-production-health-brief-slack.md) — load **only** at compose time (step 2 of **Run path**).

## Severity → TL;DR mapping

| Condition                                               | TL;DR    |
| ------------------------------------------------------- | -------- |
| Any P0 user-visible or error_boundary with rising users | 🔴 act   |
| New API 5xx cluster or runtime errors on core routes    | 🔴 or 🟡 |
| Only P2 perf or single-user noise                       | 🟡 watch |
| No new 24h issues; no P0/P1; traffic normal             | 🟢 calm  |

## Safety

- Production scope only (`environment:production`) unless schedule args say otherwise
- Do not `update_issue` resolve/ignore (even when opening a fix PR)
- Do not post to public channels with PII — Sentry issue titles only
- Do not open **multiple** fix PRs in one morning run; do not bundle unrelated issues

## Maintainer setup

| Item      | Action                                                                                                                                                                                                                                                                                                                                       |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cursor UI | Bootstrap paragraph only (see top of this file)                                                                                                                                                                                                                                                                                              |
| Schedule  | Daily morning (e.g. 7:00 AM ET — [maintainer-locale.md](./maintainer-locale.md))                                                                                                                                                                                                                                                           |
| Slack     | Automation **Actions** or delivery: same integration as Sentry automation (channel you chose)                                                                                                                                                                                                                                                |
| MCP       | Sentry + Vercel OAuth in the automation environment. Repo CLI: [`.cursor/mcp.json`](../../.cursor/mcp.json) **`vercel`** → **`agent mcp login vercel`**; team grant **`authorize_team_access`** for **`worldwadeweb`**; observability tools pass **`teamId`** / **`projectId`** from step 1 (resolved at runtime, not from committed files). |
| Secrets   | **No secrets on the automation itself** — [Cloud Agents → Secrets](https://cursor.com/dashboard/cloud-agents): add **`CRON_SECRET`** (Runtime Secret, same value as Vercel **production**). Automation **Environment** must point at that Cloud env; **Save** after re-selecting env. Pulse fetch uses a Playwright User-Agent for the existing firewall bypass; optional **`VERCEL_AUTOMATION_BYPASS_SECRET`** — [platform.md → Cursor automation secrets](../../docs/handbook/platform.md#cursor-automation-secrets). |
| Companion | [Sentry incident investigation](./sentry-incident-investigation.md) — full fix policy; morning brief may open **one** PR/run when gates pass, else hand off here                                                                                                                                                                             |

## Trigger context

Defaults and JSON fields: [automation-trigger-scope.md](./automation-trigger-scope.md) (`open_pr`, `max_prs`, `test_run`). **Scheduled:** `open_pr: true`, `max_prs: 1`. **Manual test:** `test_run: true`, `open_pr: false`.
