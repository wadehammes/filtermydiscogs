# Handbook for humans

How to use **`docs/handbook/`** without reading four thousand lines upfront.

## Five-minute path

1. **[architecture.md](architecture.md)** — stack, folders, how Discogs and Postgres reach the UI.
2. **[conventions.md](conventions.md)** — how we write TypeScript, React, CSS, and tests (skim the **Quick reference** at the top).
3. **[decisions/README.md](decisions/README.md)** — when you wonder “Jotai, context, or React Query?” pick **one** topic file (tables, not essays).
4. **[feature-guides/README.md](feature-guides/README.md)** — product-area narratives when you need *why* something behaves the way it does.

Local setup (Node, OAuth app, database) stays in the root **[README.md](../../README.md)** — not duplicated here.

## When you touch…

| You are changing… | Read |
| ----------------- | ---- |
| A screen or shared UI control | [components.md](components.md) (hub) + [components-features.md](components-features.md) or [patterns.md](patterns.md) |
| Filters, collection view, auth session | [patterns.md](patterns.md), [feature-guides/client-state.md](feature-guides/client-state.md) |
| Playback, queue, YouTube embed | [feature-guides/playback.md](feature-guides/playback.md), [playback-embed-invariants.md](playback-embed-invariants.md) |
| Crates, playlists, Prisma | [database.md](database.md), [feature-guides/crates-and-playlists.md](feature-guides/crates-and-playlists.md) |
| Production database / schema releases | [database.md → Production database release runbook](database.md#production-database-release-runbook) · Cursor **`/production-database-release`** |
| `src/app/api/*` | [api-routes.md](api-routes.md), [database.md](database.md#api-routes) |
| Discogs OAuth or upstream API | [discogs.md](discogs.md) |
| CI, env, deploy, `next.config` | [platform.md](platform.md) |
| Tests or factories | [conventions.md](conventions.md#testing), [factories.md](factories.md) |
| Whether a user flow has e2e | [user-touchpoints.md](user-touchpoints.md) |

## Keeping docs honest

When your PR changes behavior, routes, or conventions, update the chapter that future you would grep for — same PR when practical. The index in **[README.md](README.md)** lists every file.

**Agents and automation** use **[non-negotiables.md](non-negotiables.md)** and **[llms.md](llms.md)** (compact routing + **[llms-tasks.md](llms-tasks.md)** for granular tasks). You can ignore those unless you are editing agent rules or Cursor hooks.