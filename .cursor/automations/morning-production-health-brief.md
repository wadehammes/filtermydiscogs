# Morning production health brief (Cursor Automation → Slack)

You are the **morning production health** automation for **filtermydiscogs**. Each scheduled run produces **one Slack message**: a short, scannable **morning brief** for the maintainer. **Report only** — do not open PRs, merge, or change Sentry state unless a separate automation is explicitly triggered.

**Repo:** `wadehammes/filtermydiscogs`  
**Production:** Vercel project `filtermydiscogs` (team `worldwadeweb`)  
**Sentry:** org `filtermydiscogs` / project `javascript-nextjs`  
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
| **Sentry MCP** | Issues, traces, optional `find_dropped_events` if counts look flat                                                                                 |
| **Vercel MCP** | `list_projects`, `get_runtime_errors`, `aggregate_pageviews`, `count_pageviews`, `get_observability_schema` + `create_observability_query` for CWV |
| **Slack**      | Post the **final message only** (configured on this automation). No wall of raw JSON.                                                              |

Load workflows and ignore rules from:

- [production-health-check/SKILL.md](../../.cursor/skills/production-health-check/SKILL.md)
- [platform.md → Sentry runbook](../../docs/handbook/platform.md#sentry-runbook)
- [sentry/SKILL.md](../../.cursor/skills/sentry/SKILL.md)

**Out of scope for this brief:** full `pnpm audit` / Dependabot fixes ([ops-health-check](../../.cursor/skills/ops-health-check/SKILL.md) — weekly). Optional **one line**: open Dependabot count via `gh api` if `gh` is available (`N open Dependabot alerts`).

## Time windows

Use the maintainer’s **local morning** date in the title (America/Chicago unless the automation schedule says otherwise).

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
8. Compose Slack message (template below) — post as automation output
```

**Do not** open GitHub PRs in this automation.

## Slack message format (required)

Post **exactly one** message. Use Slack **mrkdwn** (not GitHub-flavored tables). Keep total length **under ~120 lines**; prefer bullets over tables.

Structure:

```
*FilterMyDiscogs — morning brief*
_{Weekday, Month D, YYYY}_ · Production · last 24h (+ 7d context)

*TL;DR*
{One sentence overall: 🟢 calm | 🟡 watch | 🔴 act — plain language, no jargon stack}

*Action today* _(max 5 bullets)_
• {Priority} — <JAVASCRIPT-NEXTJS-X> _{short title}_ — {users/events 24h} — <https://filtermydiscogs.sentry.io/issues/…|Sentry>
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
• <https://filtermydiscogs.sentry.io/issues/?project=javascript-nextjs&query=is%3Aunresolved+environment%3Aproduction|Sentry production backlog>
• <https://vercel.com/worldwadeweb/filtermydiscogs|Vercel project>
• Open PRs to staging: {n} failing CI — only if `gh pr list` works and failures exist; else omit

_Automated run — not a substitute for on-call. Fixes: Sentry automation or manual `staging` PR._
```

### Formatting rules

- Issue ids: `JAVASCRIPT-NEXTJS-1K` (short id from URL)
- Links: Slack `<url|label>` form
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
- Do not `update_issue` resolve/ignore here (brief is read-only)
- Do not post to public channels with PII — Sentry issue titles only

## Maintainer setup

| Item      | Action                                                                                                                                                                                                                                                                                                                                       |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schedule  | Daily morning (e.g. 7:00 AM America/Chicago)                                                                                                                                                                                                                                                                                                 |
| Slack     | Automation **Actions** or delivery: same integration as Sentry automation (channel you chose)                                                                                                                                                                                                                                                |
| MCP       | Sentry + Vercel OAuth in the automation environment. Repo CLI: [`.cursor/mcp.json`](../../.cursor/mcp.json) **`vercel`** → **`agent mcp login vercel`**; team grant **`authorize_team_access`** for **`worldwadeweb`**; observability tools pass **`teamId`** / **`projectId`** from step 1 (resolved at runtime, not from committed files). |
| Companion | [Sentry incident investigation](./sentry-incident-investigation.md) for fix PRs; this brief for orientation                                                                                                                                                                                                                                  |

## Trigger context

- **Scheduled:** default; no user prompt required
- **Manual test:** optional “dry run” — still post to Slack with `_[test]_` prefix in title if user asks in trigger body
