# Feature guides

Essays on product areas: what users see, how the code is wired, and why we chose one design over another. Add a code excerpt only when it saves someone a grep.

Reference chapters hold inventories, route maps, and test matrices. Start there when you need a lookup table:

| You need | Chapter |
| -------- | ------- |
| “Use X, not Y” and step-by-step playbooks | [decisions.md](../decisions.md) |
| Provider order, long route tables | [patterns.md](../patterns.md) |
| Prisma fields, API inventory | [database.md](../database.md) |
| Naming, tests, lint rules | [conventions.md](../conventions.md) |
| User flows paired with e2e | [user-touchpoints.md](../user-touchpoints.md) |

## Index

| Guide | Question |
| ----- | -------- |
| [Client state](client-state.md) | Why are filters in Jotai while crates and playlists use React Query? |
| [Collection browsing](collection-browsing.md) | How does the full collection reach the grid without reloading every page? |
| [Public sharing](public-sharing.md) | Why doesn't `/playlist/[id]` hydrate every release on the server? |
| [Playback](playback.md) | Where does the YouTube queue live, and why two playback shells? |
| [Crates & playlists (Postgres)](crates-and-playlists.md) | What is an `instance_id`, and where do cover snapshots live? |
| [Collection command palette](collection-command-palette.md) | How does Ask choose filter vs set-list, and what does the gateway see? |
| [API layer & Discogs](api-and-discogs.md) | Why `api.*`, throttling, and batch release fetch? |

## Writing a guide

Read the opening sections like a short memo, not a paste of implementation notes.

1. What users experience (plain language; no long runs of `` `symbols` `` in the intro).
2. Moving parts (one small table, then links into `src/`).
3. Decisions and rationale (state the decision, then why; mention tradeoffs when they matter).
4. Optional code snapshots.
5. Maintainer-only depth at the end, or in a linked scenario catalog.

Keep paragraphs to a few sentences. Put paths and hook names in tables or bullet lists, not chained inline. CSS and layout notes belong in [components.md](../components.md). Filter and set-list regression matrices stay in [collection-command-prompt-scenarios.md](collection-command-prompt-scenarios.md) and [collection-command-set-list-prompt-scenarios.md](collection-command-set-list-prompt-scenarios.md).

When you change behavior in one of these areas, update the matching guide and the row in [llms.md](../llms.md) or [llms-tasks.md](../llms-tasks.md) for that feature.