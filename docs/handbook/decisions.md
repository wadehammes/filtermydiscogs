# Decisions (X vs Y)

Choose the right pattern before editing. **Read one topic file** — not every file in [decisions/](decisions/README.md).

**Feature narratives:** [feature-guides/README.md](feature-guides/README.md). **Task → chapter:** [llms.md](llms.md).

## Quick read (agents)

1. [false-choices.md](decisions/false-choices.md) if you framed an either/or wrong
2. [client-state.md](decisions/client-state.md) — state layers
3. [testing.md](decisions/testing.md) — spec layer, mocks, **fix product not assertions** (non-negotiable)
4. [api-and-auth.md](decisions/api-and-auth.md) — `api.*`, OAuth, public share
5. [app-router-and-rendering.md](decisions/app-router-and-rendering.md) — `page.tsx`, lazy, portals
6. [data-and-cache.md](decisions/data-and-cache.md) — IndexedDB, optimistic saves, prefs
7. [ops-and-review.md](decisions/ops-and-review.md) — `st`, Sentry, handbook finish
8. [agent-lessons.md](decisions/agent-lessons.md) — repeat mistakes (Grep; not MEMORIES)
9. [playbooks.md](decisions/playbooks.md) — step-by-step touch order

Full index: **[decisions/README.md](decisions/README.md)**.

## Topic map (stable anchors)

Legacy links may point here — each row jumps to the topic file.

| Topic | File |
| ----- | ---- |
| [False choices](#false-choices-agents) | [decisions/false-choices.md](decisions/false-choices.md) |
| [Client state and data](#client-state-and-data) | [decisions/client-state.md](decisions/client-state.md) |
| [Testing: which layer](#testing-which-layer) | [decisions/testing.md](decisions/testing.md) |
| [API and server](#api-and-server) | [decisions/api-and-auth.md](decisions/api-and-auth.md) |
| [Public vs authenticated](#public-vs-authenticated-surfaces) | [decisions/api-and-auth.md](decisions/api-and-auth.md#public-vs-authenticated-surfaces) |
| [App Router and components](#app-router-and-components) | [decisions/app-router-and-rendering.md](decisions/app-router-and-rendering.md) |
| [Monitoring and ops](#monitoring-and-ops-agents) | [decisions/ops-and-review.md](decisions/ops-and-review.md) |
| [Agent lessons (repeat mistakes)](#agent-lessons-repeat-mistakes) | [decisions/agent-lessons.md](decisions/agent-lessons.md) |
| [Branches and handbook review](#branches-and-handbook-review) | [decisions/ops-and-review.md](decisions/ops-and-review.md#branches-and-handbook-review) |
| [Feature playbooks](#feature-playbooks-touch-order) | [decisions/playbooks.md](decisions/playbooks.md) |

## False choices (agents)

See **[decisions/false-choices.md](decisions/false-choices.md)**.

## Client state and data

See **[decisions/client-state.md](decisions/client-state.md)**.

## Testing: which layer

See **[decisions/testing.md](decisions/testing.md)**.

## API and server

See **[decisions/api-and-auth.md](decisions/api-and-auth.md)**.

## Public vs authenticated surfaces

See **[decisions/api-and-auth.md § Public vs authenticated surfaces](decisions/api-and-auth.md#public-vs-authenticated-surfaces)**.

## App Router and components

See **[decisions/app-router-and-rendering.md](decisions/app-router-and-rendering.md)**.

## Monitoring and ops (agents)

See **[decisions/ops-and-review.md](decisions/ops-and-review.md)**.

## Agent lessons (repeat mistakes)

See **[decisions/agent-lessons.md](decisions/agent-lessons.md)** — warm tier between [MEMORIES.md](../../.cursor/automations/MEMORIES.md) and handbook policy. **Grep** for symptom keys; do not read the full table every session.

## Branches and handbook review

See **[decisions/ops-and-review.md § Branches](decisions/ops-and-review.md#branches-and-handbook-review)**.

## Feature playbooks (touch order)

See **[decisions/playbooks.md](decisions/playbooks.md)**.