# FilterMyDisco.gs handbook

How the app is structured, how we write code, how Discogs OAuth and the API feed the UI, and where to look when debugging or adding a feature.

**Keep docs aligned with the repo** — when behavior changes, update the matching page (same PR when you can).

## Start here

| Reader | Path |
| ------ | ---- |
| **Contributors (humans)** | **[for-humans.md](for-humans.md)** — five-minute orientation + “when you touch…” |
| **Agents / automation** | **[non-negotiables.md](non-negotiables.md)** → **[llms.md](llms.md)** (core routes) → **[llms-tasks.md](llms-tasks.md)** (detail) |
| **“Which pattern?”** | **[decisions.md](decisions.md)** → **[decisions/README.md](decisions/README.md)** (one topic file) |
| **Local machine setup** | Root **[README.md](../../README.md)** (not duplicated here) |

## Chapters

| File | What it covers |
| ---- | -------------- |
| [for-humans.md](for-humans.md) | Human-first reading order and task map |
| [glossary.md](glossary.md) | Domain terms (instance vs release, `track_key`, crates vs playlists, …) |
| [architecture.md](architecture.md) | Stack, folders, data flow |
| [feature-guides/](feature-guides/README.md) | Product-area essays (playback, sharing, client state, …) |
| [user-touchpoints.md](user-touchpoints.md) | Every user-facing flow paired with e2e coverage |
| [conventions.md](conventions.md) | TypeScript, React, CSS, testing (authoritative detail) |
| [decisions.md](decisions.md) | Decisions hub |
| [decisions/](decisions/README.md) | Topic X vs Y files + [playbooks.md](decisions/playbooks.md) |
| [api-routes.md](api-routes.md) | Auth tiers and `api.*` → route map |
| [discogs.md](discogs.md) | OAuth, API service, cookies |
| [database.md](database.md) | Prisma, crates, route handlers · [Production DB release runbook](database.md#production-database-release-runbook) |
| [patterns.md](patterns.md) | Jotai, contexts, React Query, auth, filters |
| [components.md](components.md) | UI hub (naming, scaffold, primitives summary) |
| [components-catalog.md](components-catalog.md) | Primitive / provider / public module catalogs |
| [components-testing.md](components-testing.md) | Component specs and PO regression trees |
| [components-features.md](components-features.md) | Release, crate, playback, command palette tables |
| [data-storage.md](data-storage.md) | localStorage, IndexedDB, clear-data |
| [platform.md](platform.md) | CI, env, `next.config`, stacked PRs, Cursor |
| [factories.md](factories.md) | Test factories |
| [source-layout.md](source-layout.md) | `src/` module map |
| [playback-embed-invariants.md](playback-embed-invariants.md) | Embed ↔ queue contract |
| [playback-manual-queue.md](playback-manual-queue.md) | Manual queue curation |
| [playback-embed-simplification.md](playback-embed-simplification.md) | Embed refactor plan |
| [non-negotiables.md](non-negotiables.md) | Agent digest + context efficiency |
| [agent-workflow.md](agent-workflow.md) | Finish checklist, automations, token budgets |
| [llms.md](llms.md) | Compact task → chapter routing (agents) |
| [llms-tasks.md](llms-tasks.md) | Detailed task routes by area |