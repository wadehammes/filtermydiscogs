---

name: production-health-check
description: >-
  Sweep production Sentry (open issues, slow traces/spans) and Vercel (runtime errors,
  Web Analytics, Speed Insights / observability) and report PR-worthy findings.
  Use when the user asks for a production health check, monitoring sweep, Sentry + Vercel
  report, or ideas for fix PRs from observability data.
---

# Production health check (Sentry + Vercel)

Operational **product** health — errors, latency, traffic, and Core Web Vitals — not dependency security. For Dependabot / `pnpm audit`, use [ops-health-check](../ops-health-check/SKILL.md). For deep Sentry conventions, use [sentry](../sentry/SKILL.md) and [platform.md → Sentry runbook](../../docs/handbook/platform.md#sentry-runbook).

**Output:** A dated report with **PR candidates** (actionable fixes in `src/`), **monitor** items, and **ignore** items (documented noise). Open stacks/PRs only when the user asks; default is recommend + cite issue ids. Human-facing dates/times: [maintainer-locale.md](../../.cursor/automations/maintainer-locale.md) (`America/New_York`, **`ET`**).

**Scheduled Slack brief:** Daily digest in [morning-production-health-brief.md](../../.cursor/automations/morning-production-health-brief.md) — Slack first (layout: [automation-slack-readability.md](../../.cursor/automations/automation-slack-readability.md) + [morning template](../../.cursor/automations/templates/morning-production-health-brief-slack.md)), then **optional one** P0/P1 fix PR/run when triggers/gates pass ([sentry-incident-investigation.md](../../.cursor/automations/sentry-incident-investigation.md) workflow).

## Prerequisites

| Integration      | Setup                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Sentry MCP**   | OAuth: **Sentry** plugin in Cursor **Settings → MCP** (not a duplicate HTTP `sentry` in [`.cursor/mcp.json`](../../.cursor/mcp.json)). Org **`filtermydiscogs`**, project **`fmd-nextjs`**.                                                                                                                                                                                            |
| **Vercel MCP**   | Repo [`.cursor/mcp.json`](../../.cursor/mcp.json) → **`vercel`** (`https://mcp.vercel.com`). CLI/agent: **`agent mcp login vercel`**. IDE: **Settings → MCP → vercel** (or Vercel plugin). If **403** on team scope, call **`authorize_team_access`** for **`worldwadeweb`** and retry; set Vercel **default team** to **worldwadeweb** for **`get_observability_schema`** (no `teamId` param). |
| **Vercel scope** | Team **`worldwadeweb`** (release gate in [platform.md](../../docs/handbook/platform.md)); project **`filtermydiscogs`** unless `.vercel/project.json` says otherwise. Discover ids: **`list_projects`** (filter by name), or read **`.vercel/project.json`** (`projectId`, `orgId`).                                                                                                            |

Default lookback: **7d** for analytics/CWV; **24h–7d** for errors and spans unless the user specifies.

## Workflow (run in order)

```
- [ ] 1. Resolve Vercel projectId + teamId
- [ ] 2. Sentry issue sweeps (production + priority views)
- [ ] 3. Sentry traces (slow / hot routes)
- [ ] 4. Vercel runtime errors (production)
- [ ] 5. Vercel Web Analytics (pageviews / top routes)
- [ ] 6. Vercel Speed Insights / observability (CWV, RES)
- [ ] 7. Correlate + classify PR candidates
- [ ] 8. Emit report (template below)
```

### 1 — Vercel scope

```text
list_projects (team: worldwadeweb) → projectId for filtermydiscogs
```

If missing locally, user may run `vercel link` once; agents use MCP only.

### 2 — Sentry issues

Use **`search_issues`** (limit 25–50, `period: 7d` or `30d`). Run these queries from the [runbook saved searches](../../docs/handbook/platform.md#sentry-runbook):

| Pass        | Query                                                               | Why                             |
| ----------- | ------------------------------------------------------------------- | ------------------------------- |
| Backlog     | `is:unresolved environment:production`                              | All prod work                   |
| User impact | `is:unresolved environment:production user.visible:true`            | Toasts / boundary / skip UX     |
| Crashes     | `is:unresolved environment:production client.domain:error_boundary` | Retry screens                   |
| API         | `is:unresolved environment:production tags[api.route]:*`            | **5xx** handlers                |
| Feedback    | `issue.category:feedback`                                           | User reports (triage before PR) |
| New         | `is:unresolved environment:production firstSeen:-7d`                | Regressions                     |

For each **PR candidate** issue: **`get_sentry_resource`** or **`get_issue_details`** — confirm stack frames under **`src/`**, read tags (`user.visible`, `api.route`, `playback.*`, `client.domain`). Apply the runbook **“Is this fatal?”** tree ([platform.md](../../docs/handbook/platform.md#error-monitoring-sentry)).

**Do not open PRs for** (resolve/ignore/monitor only): handbook **beforeSend** drops, single-user extension noise, expected **YouTube Embed Error** when Seer/actionability is low and users are few — unless **`user.visible:true`** and user count is rising.

**Playback / Discogs triage:** [runbook § Playback embed skips](../../docs/handbook/platform.md#sentry-runbook) and **Performance / slow endpoints** (throttle queue vs slow HTTP).

### 3 — Sentry traces and spans

Use **`search_traces`** with `period: 7d`, `limit: 20`, sorts like **`-p95(span.duration)`** or **`-count()`** when supported.

Example intents (natural language or Sentry syntax):

- Slow App Router: `environment:production transaction.op:http.server p95(span.duration):>3s`
- Slow APIs: `environment:production span.description:"GET /api/*" p95(span.duration):>2s`
- Discogs queue: spans with throttle metadata — see [runbook → Performance](../../docs/handbook/platform.md#sentry-runbook) (`discogs.throttle.*` on traces)

Drill into outliers: **`get_trace_details`** / **`get_span_details`**. PR-worthy when: owned route in `src/app/api` or SSR path, not explained by cold start + throttle alone, or fix is documented (e.g. wrong rate-limit bucket on **`/api/tracks/stats`**).

Optional: **`search_errors`** for error event trends; **`find_dropped_events`** if counts look artificially flat.

### 4 — Vercel runtime errors

**`get_runtime_errors`**: `projectId`, `teamId`, `since: "7d"` (max window). Group by route; cross-check Sentry **`api.route`** issues.

PR candidate: recurring cluster on a route with message pointing at app code (not upstream HTML/502 only).

### 5 — Vercel Web Analytics

**`aggregate_pageviews`** (production via default filter):

- `by: ["route"]` or `["requestPath"]`, `since` / `until` (ISO or ms), `limit: 15`
- **Morning brief:** also run separate aggregates — `referrerHostname`, `country`, `deviceType`; `utmSource` when campaigns matter (`limit: 5–8` each)
- Ad-hoc reports: add `deviceType`, `country`, or `referrerHostname` when explaining a traffic shift

**`count_pageviews`**: single total for the window (sanity check).

PR candidate: sharp drop or spike on a primary route (`/collection`, `/`, `/releases`) — investigate deploy timing + Sentry regressions, not code unless repro exists.

### 6 — Vercel Speed Insights / observability

1. **`get_observability_schema`** — list metric ids for Speed Insights / vitals (names change; never hard-code from memory).
2. **`create_observability_query`** — scope: `{ "type": "project", "projectId": "<id>" }` (exact shape from schema). Typical goals:
   - Worst **LCP** / **INP** / **CLS** / **TTFB** / **Real Experience Score** by **`route`** or path
   - Compare **p75** vs **p95** over `7d`
3. If schema/query fails (auth, plan): report **dashboard links** and what MCP could not fetch; user can confirm in [Speed Insights](https://vercel.com) and [Analytics](https://vercel.com) tabs.

PR candidate: CWV **poor** on high-traffic routes ([analytics top routes](#5--vercel-web-analytics)); tie to known patterns in [patterns.md → LCP preconnect](../../docs/handbook/patterns.md) and layout/playback surfaces.

### 7 — Classify findings

| Tier   | Label         | Criteria                                                               | Typical action                            |
| ------ | ------------- | ---------------------------------------------------------------------- | ----------------------------------------- |
| **P0** | `fix-now`     | Prod + `user.visible:true` or error_boundary + multiple users / rising | Stack layer + `Fixes FMD-NEXTJS-*` |
| **P1** | `fix-soon`    | API **5xx**, runtime error cluster, slow owned span p95                | Targeted handler/SSR perf PR              |
| **P2** | `perf`        | CWV poor on top routes; throttle misconfig per runbook                 | Perf PR (measure before/after)            |
| **P3** | `investigate` | Feedback, single-user, ambiguous upstream                              | Monitor or product triage                 |
| **—**  | `ignore`      | Documented third-party / embed noise                                   | Sentry ignore reason, no PR               |

Group related issues (same fingerprint, same route) into **one proposed PR** when sensible ([stacked-prs](../stacked-prs/SKILL.md) for dependent changes).

Before suggesting implementation: **`grep`** / [handbook-routing](../handbook-routing/SKILL.md) for the feature area; cite handbook sections in the report.

## Report template

```markdown
## Production health — <ISO date>

### Summary

<2–4 sentences: overall risk, top P0/P1 count, any deploy correlation>

### Sentry — open production issues

| Issue               | Users / events | Verdict                    | Proposed PR |
| ------------------- | -------------- | -------------------------- | ----------- |
| FMD-NEXTJS-* | …              | fix-now / ignore / monitor | <one line>  |

Dashboard: https://filtermydiscogs.sentry.io/issues/?project=fmd-nextjs&query=is%3Aunresolved+environment%3Aproduction

### Sentry — slow traces (7d)

| Route / transaction | p95 or signal | Notes |
| ------------------- | ------------- | ----- |

### Vercel — runtime errors (7d)

<clusters or “none meaningful”>

### Vercel — analytics (7d)

- Total pageviews: …
- Top routes: …

### Vercel — Speed Insights / CWV (7d)

| Route | Metric | Value | Verdict |
| ----- | ------ | ----- | ------- |

### Recommended PRs (stack on `staging`)

1. **<title>** — Fixes FMD-NEXTJS-* — <scope / files hint>
2. …

### Not for code (document only)

- …

### MCP / auth gaps

- …
```

## When the user wants PRs

1. **`st view --json`** → **`st create`** or **`st add`** on **`staging`**.
2. One concern per layer; commit with **`./scripts/git-commit.sh`**.
3. PR body: link Sentry ids, Vercel route/metric evidence; **`mise run pr-prep`** before push ([lint-all rule](../../.cursor/rules/lint-all-before-finish.mdc)).
4. Do **not** **`update_issue`** resolve in Sentry until the fix is merged (see [sentry](../sentry/SKILL.md)).

## Related

- [reference.md](./reference.md) — query cheat sheet, throttle span notes
- [ops-health-check](../ops-health-check/SKILL.md) — npm/Dependabot
- [platform.md → Analytics](../../docs/handbook/platform.md#analytics) — Vercel vs GTM consent
