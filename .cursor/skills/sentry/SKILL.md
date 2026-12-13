---

name: sentry
description: >-
  Triage production errors via Sentry MCP (search issues, issue details, resolve/ignore,
  dropped events). Use when investigating Sentry issues, regressions, or alert spikes.
---

# Sentry MCP (this repo)

- **MCP:** Official **Sentry** Cursor plugin (HTTP to `https://mcp.sentry.dev/mcp`) — not a second HTTP entry in [`.cursor/mcp.json`](../../.cursor/mcp.json). Duplicate **`sentry`** servers in MCP settings fight OAuth and show **0 tools** / **not connected**.
- **Auth:** **Settings → MCP** (or **Plugins → Sentry**) → **Connect** / sign in with your Sentry account. Org **`filtermydiscogs`**, project **`fmd-nextjs`** — pass **`organizationSlug`** / **`projectSlug`** on tools when needed (plugin session is org-wide).
- **Optional HTTP-only config:** If you must add a manual server, use one URL only — e.g. `https://mcp.sentry.dev/mcp/filtermydiscogs/fmd-nextjs` — and **disable** the plugin MCP so only one Sentry connection exists.
- **Runbook:** [platform.md → Sentry runbook](../../docs/handbook/platform.md#sentry-runbook) (saved searches, tags, **`Fixes FMD-NEXTJS-*`** in PRs).

## When to use MCP vs the UI

| Goal                             | MCP tools (discover via MCP tool list after auth)                                       |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| Open backlog / filter production | **`search_issues`** with handbook queries (e.g. `is:unresolved environment:production`) |
| Issue stack, events, metadata    | **`get_sentry_resource`** (issue URL or id)                                             |
| Flat charts / quota              | **`find_dropped_events`**                                                               |
| Triage after fix shipped         | **`update_issue`** (resolve / ignore with reason)                                       |

Prefer MCP for agent-driven triage; use the [issue dashboard](https://filtermydiscogs.sentry.io/issues/?project=fmd-nextjs) for Session Replay and deep event UI.

## Conventions

- Issue short ids in commits/PRs: **`Fixes FMD-NEXTJS-<letter>`** (from the issue URL; pre-rename issues keep **`JAVASCRIPT-NEXTJS-*`**).
- **`user.visible:true`** and **`client.domain:error_boundary`** = user-facing priority (see runbook tag table).
- Do not confuse Sentry (ops errors) with GTM/product analytics.
