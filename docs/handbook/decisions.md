# Decisions (X vs Y)

Short **choose-the-right-tool** guide for agents and contributors. When a row points to a chapter, read that chapter before editing—not this page alone.

**Narrative feature docs (decisions + code examples):** [feature-guides/README.md](feature-guides/README.md) — use when you need *why* a flow works the way it does (e.g. public playlist `snapshotsOnly`, playback shells), not just which file to edit.

## Quick read (agents)

If you only have a few minutes:

1. [State and data](#client-state-and-data) — [false choices](#false-choices-agents) if you framed “Jotai vs Query”
2. [Tests](#testing-which-layer)
3. [API and auth](#api-and-server)
4. [Branches and review](#branches-and-handbook-review)
5. [Public vs authenticated](#public-vs-authenticated-surfaces)
6. [Monitoring and ops](#monitoring-and-ops-agents)
7. Feature *why*: [feature-guides/README.md](feature-guides/README.md) — task map: [llms.md](llms.md); playbooks below

## Monitoring and ops (agents)

| If you need… | Use | Not |
| ------------ | --- | --- |
| Overnight prod errors, traffic, CWV | [production-health-check skill](../../.cursor/skills/production-health-check/SKILL.md) / [morning brief automation](../../.cursor/automations/morning-production-health-brief.md) | `pnpm audit` alone |
| Dependabot / npm advisories | [ops-health-check skill](../../.cursor/skills/ops-health-check/SKILL.md) / `mise run ops-health` | Sentry issue sweep as security fix |
| Trunk handbook + Fallow drift | **`/handbook-review full staging snapshot`** — [handbook-fallow-drift automation](../../.cursor/automations/handbook-fallow-drift.md) | Feature-branch **`/handbook-review`** with no args |

Index: [agent-workflow.md → Cursor automations](agent-workflow.md#cursor-automations-scheduled-agents).

## Branches and handbook review

| If you need… | Use | Not |
| ------------ | --- | --- |
| New feature or fix branch | **`st view --json`** → **`st create`** / **`st add`** on **`staging`** | **`git checkout -b`** for stack work |
| Push + open/update PR | **`./scripts/git-commit.sh`**, **`st ss --auto`**, **`gh pr edit`** | Raw **`git commit`** in agent sessions |
| Review **this PR layer** vs parent | **`/handbook-review`** (no args) — base = PR parent from **`gh pr view`** | Diffing only against **`staging`** when stacked |
| Prove **trunk** at a SHA | **`/handbook-review full staging snapshot`** | No-arg review while on **`origin/staging`** expecting a layer diff |

Details: [conventions.md §8](conventions.md#non-negotiables-substantive-work-and-agents), [stacked-prs skill](../../.cursor/skills/stacked-prs/SKILL.md), [handbook-review command](../../.cursor/commands/handbook-review.md).

## Sentry (production)

| Signal | Action | Not |
| ------ | ------ | --- |
| **`user.visible:true`** or **error_boundary**, rising users | Fix in **`src/`** on **`staging`** — PR **`Fixes FMD-NEXTJS-*`** | Ignoring without triage |
| Stack under **`src/`**, new/regressed API **5xx** | TDD fix ([sentry-incident investigation](../../.cursor/automations/sentry-incident-investigation.md)) | “Fix” handbook **`beforeSend`** drops in app code |
| Expected noise (GTM YouTube, extensions, pool blip, OAuth 401 identity) | Monitor or **ignore with reason** ([platform.md → Sentry runbook](platform.md#sentry-runbook)) | Drive-by PR |
| **`issue.category:feedback`** (Collection Ask / playback skip) | Product triage — [feedback digest](../../.cursor/automations/sentry-feedback-digest.md), feature guide | Auto-merge prompt edits without review |

Details: [sentry skill](../../.cursor/skills/sentry/SKILL.md).

## Monitoring and ops (agents)

| If you need… | Use | Not |
| ------------ | --- | --- |
| Overnight prod errors, traffic, CWV | [production-health-check skill](../../.cursor/skills/production-health-check/SKILL.md) / [morning brief automation](../../.cursor/automations/morning-production-health-brief.md) | `pnpm audit` alone |
| Dependabot / npm advisories | [ops-health-check skill](../../.cursor/skills/ops-health-check/SKILL.md) / `mise run ops-health` | Sentry issue sweep as security fix |
| Trunk handbook + Fallow drift | **`/handbook-review full staging snapshot`** — [handbook-fallow-drift automation](../../.cursor/automations/handbook-fallow-drift.md) | Feature-branch **`/handbook-review`** with no args |

Index: [agent-workflow.md → Cursor automations](agent-workflow.md#cursor-automations-scheduled-agents).

## Client state and data

**Three layers (not interchangeable):** **Jotai** or **Context/`useState`** for client UI; **React Query** only for **server-backed** data from our API. The usual mistake is a new **context** or **`useState`** tree for filters—not “Jotai instead of Query.”

| If you need… | Use | Not |
| ------------ | --- | --- |
| Filters, view mode, derived release lists on the client | **Jotai** ([`src/atoms/`](../../src/atoms/), [`useFilterAtoms`](../../src/hooks/useFilterAtoms.hook.ts) / [`useViewAtoms`](../../src/hooks/useViewAtoms.hook.ts)) | **Context** / prop drilling for high-churn collection UI |
| OAuth session, theme, collection **pagination metadata** | **Context + `useReducer`** | Jotai for session lifecycle |
| One-off local UI (single component, not shared) | **`useState`** in the component | Global atom or provider |
| Crates/playlists/prefs/release detail from the server | **React Query** hooks in [`src/hooks/queries/`](../../src/hooks/queries/) + mutations in [`src/hooks/mutations/`](../../src/hooks/mutations/) | Jotai or context holding server payloads |
| Crate drawer, active crate, layout mutations | **`CrateProvider`** + React Query | Local crate copies without invalidation |
| Many subscribers to UI-only derived state | **Jotai atoms** | New context for every toggle |
| Persisted filter/view prefs on the client | **`atomWithStorage`** + keys in [`storageKeys.ts`](../../src/constants/storageKeys.ts) | Ad-hoc `localStorage` keys |

Details: [patterns.md → Provider stack](patterns.md#provider-stack), [architecture.md → Client state](architecture.md#tech-stack), [feature-guides/client-state.md](feature-guides/client-state.md).

## False choices (agents)

Common **either/or** misreads—both sides are often correct for **different** layers.

| If you assumed… | Correct split |
| --------------- | ------------- |
| **Jotai *or* React Query** for collection filters / view | **Jotai *or* context/`useState`** on the client ([above](#client-state-and-data)); **React Query** only for server-backed API data—not an alternative to Jotai for filters |
| Mock **`useQuery`** / files under `src/hooks/queries/` in feature specs | Mock **`api.*`**; let query hooks run in **`TestProviders`** ([Testing](#testing-which-layer)) |
| New **`useFooQuery.hook.spec.ts`** under `queries/` | **`src/hooks/useFoo.hook.spec.ts`** (call site) or **`route.spec.ts`** (HTTP contract)—not thin wrapper specs in `queries/` |
| **`mockApiResponse`** inside **`.spec.tsx`** | Mocks in **`<Name>.po.tsx`** **`setupMocks()`** only |
| **Fallow *or* Knip** for dead code | **Knip** = CI gate (`pnpm knip:ci`); **Fallow** = optional cycles/complexity/audit ([platform.md → Fallow vs Knip](platform.md#fallow-vs-knip)) |
| Trust **cookie** user id on private routes | **Verified OAuth identity** via route helpers—not display cookies alone ([api-routes.md](api-routes.md)) |
| **MSW** in Jest component tests for `/api/*` | **`api.*`** stubs in POs/hooks; **Playwright + MSW** for E2E ([platform.md → E2E MSW](platform.md#e2e-msw-register-new-client-api-fetches)) |
| **Context + reducer *or* React Query** for every new global concern | **Context + reducer** for session lifecycle / pagination metadata; **React Query** for server payloads; **Jotai** for high-churn derived UI—often **all three** in one flow, not one winner |

## App Router and components

| If you need… | Use | Not |
| ------------ | --- | --- |
| Route metadata, static shells | Thin server **`page.tsx`** | Business logic in server page |
| Interactive collection/crate/playback UI | Co-located **`*Client.tsx`** static-imported from `page.tsx` | `next/dynamic` on core `*Client` chunks (Turbopack dev breakage) |
| Loading UI during navigation | Segment **`loading.tsx`** + shared loaders | Client-only spinners that fight PPR |
| Pathname only on click (e.g. support toast) | **`window.location.pathname`** in the handler | **`usePathname`** at render when avoidable |
| New component folder | **`pnpm scaffold <Name>`** | Hand-authored folder trees |

Details: [architecture.md](architecture.md), [components.md](components.md), [platform.md → PPR](platform.md).

## API and server

| If you need… | Use | Not |
| ------------ | --- | --- |
| Browser calls our App Router APIs | **`api.*`** in [`src/api/urls.ts`](../../src/api/urls.ts) | Inline `/api/...` strings in components |
| New authenticated JSON response | **`privateRouteJson`** / **`createErrorResponse`** | Ad-hoc `Response.json` shapes |
| Request body/query validation on routes | Zod in [`src/lib/validation/`](../../src/lib/validation/) + [`parseRequestBody`](../../src/lib/validation/parseRequestBody.ts) | Inline validation in the handler |
| Discogs upstream calls | [`discogs-oauth.service.ts`](../../src/services/discogs-oauth.service.ts) | Unsigned `fetch` to Discogs |
| Username validation in routes | **`isValidDiscogsUsername`** | Copy-paste regex |

Details: [api-routes.md](api-routes.md), [database.md → API routes](database.md#api-routes), [discogs.md](discogs.md).

## Testing: which layer

| If you are testing… | Prefer | Avoid |
| ------------------- | ------ | ----- |
| Component UI + interactions | **`<Name>.spec.tsx`** + **`<Name>.po.tsx`** (mocks in PO) | `mockApiResponse` inside `.spec.tsx` |
| Hook behavior (queries/mutations bypassed) | **`* .hook.spec.ts`** — mock **`api.*`** in `beforeEach`, flat **`describe`** | Mocking files under `src/hooks/queries/` |
| Pure merge/sort/cache logic | **`src/utils/*.spec.ts`** first (TDD) | Heavy logic only in hook specs |
| App Route Handler | Co-located **`route.spec.ts`** | Component test as API substitute |
| Playback queue / embed contract | Themed **`releasePlayback.context.*.spec.tsx`** + [playback-embed-invariants.md](playback-embed-invariants.md) | One giant playback spec |
| Full browser journey | **Playwright** under `e2e/` with MSW fixture | Duplicating E2E logic in Jest |
| New client **`/api/*`** used from UI, playback, or Collection Ask | Add/update **`e2e/`** smoke + MSW handlers ([platform.md → E2E MSW](platform.md#e2e-msw-register-new-client-api-fetches)) | Jest-only when §9 applies |

Details: [conventions.md → Non-negotiables](conventions.md#non-negotiables-substantive-work-and-agents) (including **`st`** / gh-stack §8), [conventions.md → Testing](conventions.md#testing).

## Docs and agent finish

| If you changed… | Update |
| --------------- | ------ |
| Behavior, routes, hooks, tests patterns | Matching **`docs/handbook/*.md`** ([llms.md](llms.md)) |
| User-facing features, setup, tech stack in README | Root **[README.md](../../README.md)** |
| Storage, clear-data, privacy-relevant behavior | [data-storage.md](data-storage.md) + About/Legal copy |
| New `api.*` method or route shape | [api-routes.md](api-routes.md) and/or [database.md](database.md) |

Details: [agent-workflow.md](agent-workflow.md), [AGENTS.md](../../AGENTS.md).

## Public vs authenticated surfaces

| Surface | Playback | Crate/playlist data |
| ------- | -------- | ------------------- |
| Authenticated app (`/collection`, `/crates/…`) | [`AuthenticatedProvidersGate`](../../src/components/AuthenticatedProvidersGate.component.tsx) | Full OAuth + private APIs |
| Public share (`/crate/[id]`, `/playlist/[id]`, `/release/[id]`) | [`PublicSharePlaybackShell`](../../src/components/PublicSharePlaybackShell/PublicSharePlaybackShell.component.tsx) when logged out | Public GET routes + SSR helpers |
| Marketing (home, about, legal) | No global playback shell | N/A |

Details: [patterns.md → Public share vs authenticated app](patterns.md#public-share-vs-authenticated-app).

## Feature playbooks (touch order)

Ordered checklists for common changes—extend, do not fork, existing modules.

### New client filter or sort behavior

1. Read [patterns.md](patterns.md) (filters) and [glossary.md](glossary.md) (session vs saved prefs).
2. **Atoms** — [`filters.atoms.ts`](../../src/atoms/filters.atoms.ts) / [`useFilterAtoms`](../../src/hooks/useFilterAtoms.hook.ts); persist only when product requires **`User.preferences`** sync.
3. **UI** — filters drawer / header controls; CSS under existing block classes ([conventions.md](conventions.md)).
4. **Tests** — util spec if logic is pure; else [`useFilterAtoms.hook.spec.ts`](../../src/hooks/useFilterAtoms.hook.spec.ts) or PO-owned component spec; factories for release data.
5. **Docs** — [patterns.md](patterns.md) if behavior or persistence changes.

### New `api.*` method + App Route

1. [api-routes.md](api-routes.md) auth tier + [database.md → Request validation](database.md#api-routes).
2. Zod schema in [`src/lib/validation/`](../../src/lib/validation/).
3. Handler under [`src/app/api/`](../../src/app/api/) — **`getVerifiedUserFromRequestWithRateLimit`** where required; **`privateRouteJson`** for private JSON.
4. Endpoint in [`src/api/endpoints/`](../../src/api/endpoints/) + wire [`urls.ts`](../../src/api/urls.ts).
5. React Query hook/mutation + query keys if client-facing.
6. **`route.spec.ts`** + hook/mutation spec; update [api-routes.md](api-routes.md) / [database.md](database.md) tables.

### New React Query hook or mutation

1. [decisions.md → Client state](#client-state-and-data) — do not add specs under `src/hooks/queries/`.
2. Call **`api.*`** only from hook; components use the hook.
3. Query keys in existing `*QueryKeys` module; align stale time with neighbors in [patterns.md](patterns.md).
4. **TDD** — flat `describe`, factories, mock `api` in `beforeEach` ([conventions.md](conventions.md)).
5. Update [patterns.md](patterns.md) React Query table if the hook is part of a documented flow.

### New UI component

1. **`pnpm scaffold <Name>`** — [components.md](components.md).
2. PO if interactions need API/auth mocks; **`.spec.tsx`** imports PO only.
3. If release/playback/crate context needed, use documented test trees ([conventions.md → TestProviders](conventions.md#testing)).
4. No comments rule; mobile-first CSS; `data-testid` via `fmd…` on PO.

### New GTM analytics event

1. [platform.md → Analytics](platform.md#analytics) — add helper in [`productAnalyticsEvents.ts`](../../src/analytics/productAnalyticsEvents.ts) only (pushes **`dataLayer`**; no server ingest).
2. Fire from **completed action** in hook/context success path—not raw button `onClick`.
3. **`productAnalyticsEvents.spec.ts`** + consent gating ([patterns.md](patterns.md)).

### Playback / queue behavior change

1. [playback-embed-invariants.md](playback-embed-invariants.md) + [playback-manual-queue.md](playback-manual-queue.md).
2. Prefer pure utils in [`src/utils/`](../../src/utils/) with spec first; keep provider/hook thin.
3. Mock YouTube helpers per [conventions.md → Playback specs](conventions.md#testing).
4. Update invariant doc search strings if embed contract shifts.

### Storage, prefs, or clear-data

1. [data-storage.md](data-storage.md) — keys in [`storageKeys.ts`](../../src/constants/storageKeys.ts).
2. Server: [`user/preferences`](../../src/app/api/user/preferences/route.ts) or Prisma schema ([database.md](database.md)).
3. About/Legal/Settings copy if user-visible policy changes ([data-storage.md](data-storage.md) checklist).

### Collection Command palette (Ask)

1. Read [feature-guides/collection-command-palette.md](feature-guides/collection-command-palette.md) — filter vs set-list routing, gateway, feedback tags.
2. **Server** — [`interpret-prompt` route](../../src/app/api/collection/interpret-prompt/route.ts) + [`collection-command-interpret.server.ts`](../../src/lib/collection-command-interpret.server.ts); auth + rate limit per [api-routes.md](api-routes.md).
3. **Client** — [`useCollectionCommandPalette`](../../src/hooks/useCollectionCommandPalette.hook.ts); **`api.interpretCollectionCommand`** only (no raw `fetch`).
4. **Prompt rules / sanitize** — utils under [`collectionCommand*`](../../src/utils/); scenario matrix spec before changing deterministic merges.
5. **Tests** — hook spec (flat **`describe`**, mock **`api.*`**); route spec via server module mocks; component **`CollectionCommandPalette.po.tsx`** for API wiring — not in **`.spec.tsx`**.
6. **E2E** when interpret or apply changes client **`/api/*`** behavior ([conventions.md §9](conventions.md#non-negotiables-substantive-work-and-agents)).

### Prisma schema or crate persistence

1. [database.md](database.md) + [prisma-and-migrations skill](../../.cursor/skills/prisma-and-migrations/SKILL.md).
2. Edit contract/schema → **`pnpm db:migrate`** locally → **`pnpm db:generate`** (client must match).
3. Factories in [`src/tests/factories/`](../../src/tests/factories/) for new shapes; **`route.spec.ts`** for API routes that query new fields.
4. Never scope crates or user rows by cookie-only id — verified OAuth identity ([api-routes.md](api-routes.md)).
5. Update [database.md](database.md) models/API table in the same PR when behavior is user-visible.
