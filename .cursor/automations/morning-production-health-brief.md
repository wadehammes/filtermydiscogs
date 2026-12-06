# Morning production health brief (Cursor Automation → Slack)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs morning production health brief automation.

Before any substantive work: read the entire file `.cursor/automations/morning-production-health-brief.md` in the cloned repository and follow it exactly, plus `.cursor/automations/maintainer-locale.md` for dates/times in maintainer-facing output. Treat those files as the sole policy for scope, handbook routing, git workflow, and deliverables. Also obey **AGENTS.md** and workspace rules loaded from the repo.

Configured automation actions (Slack, open PR, etc.) define *where* you deliver output — not what you are allowed to do.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** when correlating releases to merges. Merge changes to **`staging`** so scheduled runs pick them up.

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

Before opening an optional fix PR, read **`docs/handbook/non-negotiables.md`** and route via **`docs/handbook/llms.md`** for touched areas (same bar as interactive agents).

Load workflows and ignore rules from:

- [production-health-check/SKILL.md](../../.cursor/skills/production-health-check/SKILL.md)
- [platform.md → Sentry runbook](../../docs/handbook/platform.md#sentry-runbook)
- [sentry/SKILL.md](../../.cursor/skills/sentry/SKILL.md)

**Out of scope for this brief:** full `pnpm audit` / Dependabot fixes — [weekly-ops-health.md](./weekly-ops-health.md). Optional **one line**: open Dependabot count via `gh api` if `gh` is available (`N open Dependabot alerts`).

## Time windows

Use [maintainer-locale.md](./maintainer-locale.md) for title date, day-boundary notes (traffic “Saturday vs Sunday”), and all clock times in the brief.

| Signal                | Primary window                                  | Compare / context                                    |
| --------------------- | ----------------------------------------------- | ---------------------------------------------------- |
| Sentry new/regressed  | `firstSeen:-24h` or events `24h`                | vs unresolved 7d backlog                             |
| Sentry user-visible   | `24h` / `7d`                                    | Rising users vs stable                               |
| Vercel runtime errors | `since: "24h"` then `7d` if sparse              | Cluster by route                                     |
| Pageviews             | `24h` vs prior `24h` (or `7d` total)            | `/`, `/collection`, `/releases`, public share routes |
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
5. Vercel: count_pageviews 24h; aggregate_pageviews top routes
6. Vercel: CWV query on top routes (schema-first)
7. Classify: fix-today / watch / known-noise
8. Compose Slack message (template below) — **post to Slack first**
9. Optional PR — only if [gates](#optional-pr-for-fixable-findings) pass (step 10)
10. Append PR link to Slack only if step 9 opened a PR (edit message or thread reply if the platform allows; else include PR URL in the automation run log)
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
- **Known noise**, **feedback-only**, **Collection Ask** triage, **P2 perf/CWV** without a paired code defect in Sentry
- Discogs upstream / no `src/` frame / needs product decision
- Fix needs refactor, unclear repro, or would violate handbook test patterns without time for TDD
- **`open_pr: false`** in trigger

### How to implement the PR (mandatory)

Follow **[sentry-incident-investigation.md](./sentry-incident-investigation.md)** end to end — not a lighter shortcut:

1. **`st view --json`** → **`st create fix/morning-<short-slug>`** on **`staging`** (never **`git checkout -b`**)
2. **TDD** when touching behavior ([conventions.md](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents)); playback never exempt
3. **`./scripts/git-commit.sh`** → **`pnpm lint:all`** + **`pnpm handbook:check`** (if `src/` touched) + **`pnpm test:changed`** (or targeted specs); **`pnpm test:e2e`** when playback, Collection Ask, or new client `/api/*` behavior changes ([conventions.md §9](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents))
4. **`st ss --auto`** → **`gh pr edit`** targeting **`staging`** per [create-pr skill](../../.cursor/skills/create-pr/SKILL.md)
5. PR body **`Fixes FMD-NEXTJS-<id>`** for the issue addressed
6. **Do not** `update_issue` resolve in Sentry; **do not** merge

### Slack when a PR was opened

Add under **Links** (or a short thread reply):

```
• <PR URL|Fix PR> — FMD-NEXTJS-X — one-line fix summary
```

Keep the brief **digestible** — technical detail lives in the PR, not Slack.

## Slack message format (required)

Post **exactly one** message. Use Slack **mrkdwn** (not GitHub-flavored tables). Keep total length **under ~120 lines**; prefer bullets over tables.

Structure:

```
*FilterMyDiscogs — morning brief*
_{Weekday, Month D, YYYY}_ · Production · last 24h (+ 7d context)

*TL;DR*
{One sentence overall: 🟢 calm | 🟡 watch | 🔴 act — plain language, no jargon stack}

*Action today* _(max 5 bullets)_
• {Priority} — <FMD-NEXTJS-X> _{short title}_ — {users/events 24h} — <https://filtermydiscogs.sentry.io/issues/…|Sentry>
  _Why:_ one line
• …
• _None_ — production stable; no P0/P1

*Overnight*
• New unresolved (24h): {n}
• User-visible open: {n} ({delta phrase if known})
• Feedback reports: {n}

*Errors worth watching* _(only if not in Action)_
• …

*Traffic* _(24h)_
• Pageviews: {total}
• Top: `/collection` {n}, `/` {n}, …
• Note: {spike/drop/normal one line, or “—”}

*Speed* _(7d, top routes)_
• {route}: {metric} {value} — {good|needs attention|unknown}
• …
• _Skipped:_ {auth/plan reason} — check Speed Insights in Vercel

*Known noise* _(no action)_
• …

*Links*
• <https://filtermydiscogs.sentry.io/issues/?project=fmd-nextjs&query=is%3Aunresolved+environment%3Aproduction|Sentry production backlog>
• <https://vercel.com/worldwadeweb/filtermydiscogs|Vercel project>
• Open PRs to staging: {n} failing CI — only if `gh pr list` works and failures exist; else omit

_Automated run — not a substitute for on-call. Optional **one** morning fix PR when gates pass; otherwise use [Sentry automation](./sentry-incident-investigation.md) or manual `staging` PR._
```

### Formatting rules

- Issue ids: `FMD-NEXTJS-1K` (short id from URL)
- Links: Slack `<url|label>` form
- **Times:** [maintainer-locale.md](./maintainer-locale.md) (`ET`, `America/New_York`)
- No large markdown tables in Slack
- No secrets, no stack traces in Slack (link to Sentry instead)
- If everything is green: TL;DR 🟢 and Action “None” — still send the brief (confirms the job ran)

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
| Companion | [Sentry incident investigation](./sentry-incident-investigation.md) — full fix policy; morning brief may open **one** PR/run when gates pass, else hand off here                                                                                                                                                                             |

## Trigger context

- **Scheduled:** default **`open_pr: true`** (Slack always; then at most one fix PR if gates pass)
- **Manual test:** `_[test]_` in title; default **`open_pr: false`** unless trigger says otherwise
