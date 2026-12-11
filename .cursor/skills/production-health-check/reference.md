# Production health check — reference

## Sentry org / project

- Org: `filtermydiscogs`
- Project: `fmd-nextjs`
- MCP: Sentry Cursor plugin (org `filtermydiscogs`, project `fmd-nextjs`)

## Issue search copy-paste

```
is:unresolved environment:production
is:unresolved environment:production user.visible:true
is:unresolved environment:production client.domain:error_boundary
is:unresolved environment:production tags[api.route]:*
tags[playback.skip_source]:*
issue.category:feedback
is:unresolved environment:production firstSeen:-7d
```

Sort: `recommended` for triage order; `freq` for volume; `new` for regressions.

## Trace search hints

Natural language examples for **`search_traces`**:

- "slowest production HTTP server transactions last 7 days"
- "p95 span duration above 3 seconds for GET /api/release"
- "production database spans with high duration"

After results: open trace → distinguish **Discogs throttle queue wait** (~30s wall, short Discogs child) vs real slow upstream. Tags: `discogs.throttle.caller`, `discogs.throttle.queue_wait_ms`, `discogs.throttle.rate_limit_wait_ms`.

Known doc fixes (verify still applicable before PR text):

- **`GET /api/tracks/stats`** — read bucket vs write bucket on rate limit helper
- **`GET /api/collection`** / playlists — cold start + auth + throttle stacking on cold instances
- Public playlist hydration — sequential Discogs work increases queue contention

## Vercel MCP calls

| Tool                         | Purpose                                       |
| ---------------------------- | --------------------------------------------- |
| `list_projects`              | Resolve `projectId`                           |
| `get_runtime_errors`         | Prod error clusters by route                  |
| `aggregate_pageviews`        | Traffic by `route`, `referrerHostname`, `country`, `deviceType`, `utmSource`, … |
| `count_pageviews`            | Window total                                  |
| `get_observability_schema`   | Metric ids for Speed Insights / observability |
| `create_observability_query` | CWV / RES by route                            |

Team for ops: slug **`worldwadeweb`** ([platform.md](../../docs/handbook/platform.md)). **Do not commit** opaque **`teamId`** / **`projectId`** in skills or automations — resolve per run: **`list_projects`** (team **`worldwadeweb`**, project **`filtermydiscogs`**), or read **`orgId`** / **`projectId`** from gitignored [`.vercel/project.json`](../../.vercel/project.json) after `vercel link`. MCP id **`vercel`** in [`.cursor/mcp.json`](../../.cursor/mcp.json); authenticate with **`agent mcp login vercel`**. Pass resolved **`teamId`** on every tool that accepts it; **`get_observability_schema`** has no `teamId` — default Vercel team must be **worldwadeweb** or call fails with **403**.

## PR message conventions

- Sentry: `Fixes FMD-NEXTJS-<letter>` in squash/PR description
- Group one PR per root cause when multiple issues share fingerprint/route
- Perf PRs: name route + metric (e.g. "Improve LCP on `/collection` — image priority / preconnect")

## Ignore list (no PR without product decision)

- GTM / widget API noise filtered in `sentryBeforeSend`
- Browser extension / unattributed script errors per `sentryThirdPartyIntegrationErrors`
- Expected embed-unavailable playback skips with low user impact (see runbook)
- Transient DB pool / `ECONNRESET` outside production-only infra rules
