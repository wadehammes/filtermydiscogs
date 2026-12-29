# Architecture

Map of FilterMyDisco.gs: technologies, top-level folders, and how Discogs collection data and Postgres crates reach the browser.

## Five-minute orientation (agents)

Skim in order when you need a mental model before editing:

1. [Tech stack](#tech-stack) — what runs where (Next; Jotai/context for client UI; Query for server data; Prisma; Base UI).
2. [Directory map](#directory-map) — `src/app`, `components`, `hooks`, `api`, `lib`.
3. [Data flow → Authenticated collection](#authenticated-collection-browsing) and [Crates](#crates).
4. [Config and quality gates](#config-and-quality-gates).
5. Unfamiliar term? [glossary.md](glossary.md). Unsure which pattern? [decisions.md](decisions.md). Humans: [for-humans.md](for-humans.md). Agents: [llms.md](llms.md) + [agent-workflow.md → LLM session start](agent-workflow.md#llm-session-start-read-once).

## Tech stack

- **Framework**: **Next.js 16** with the **App Router**. Routes and layouts live under [`src/app/`](../../src/app/).
- **UI**: React 19, TypeScript.
- **Auth & data source**: **Discogs OAuth 1.0a** and the Discogs REST API via [`src/services/discogs-oauth.service.ts`](../../src/services/discogs-oauth.service.ts).
- **Persistence**: **Prisma 8 RC** + **Vercel Postgres** for user crates and saved releases ([`src/prisma/contract.prisma`](../../src/prisma/contract.prisma), [`prisma.config.ts`](../../prisma.config.ts), client [`src/lib/db.ts`](../../src/lib/db.ts)).
- **Client state**:
  - **Jotai** — filters, view mode, and derived release lists ([`src/atoms/`](../../src/atoms/)); components subscribe via [`useFilterAtoms.hook.ts`](../../src/hooks/useFilterAtoms.hook.ts) and [`useViewAtoms.hook.ts`](../../src/hooks/useViewAtoms.hook.ts).
  - **React Context** — auth and collection pagination (**useReducer**); crate drawer/selection (**React Query** + local state); theme (**useState**). [`FiltersProvider`](../../src/context/filters.context.tsx) and [`ViewProvider`](../../src/context/view.context.tsx) are scope markers over Jotai, not duplicate state.
  - **TanStack React Query** — server-backed data (collection pages, crate mutations, dashboard stats, public crates).
- **Forms**: **React Hook Form** for submit-style dialogs and create/edit flows (see [conventions.md](conventions.md)).
- **UI libraries**: **Base UI** (`@base-ui/react`) for headless dialogs/popovers/toasts (styled via **`AppDialog`**, **`AppToaster`**, and CSS Modules), **TanStack Table** (releases list), **TanStack Charts** (dashboard), **Sharp** (image proxy for mosaic).
- **Styling**: **CSS Modules** (`.module.css`) plus global styles and theme tokens under [`src/styles/`](../../src/styles/).
- **Tooling**: **pnpm**, **Biome**, **Stylelint**, **Jest** + Testing Library, **Knip** (unused-code detection in CI).

## Directory map

### [`src/app/`](../../src/app/)

Next.js routes, layouts, and **Route Handlers** under `app/api/`.
- **Pages**: [`page.tsx`](../../src/app/page.tsx) (login/home), [`collection/`](../../src/app/collection/) (permanent redirect from `/releases`), [`crates/`](../../src/app/crates/) (hub + [`[id]/`](../../src/app/crates/[id]/page.tsx) owner workspace), [`dashboard/`](../../src/app/dashboard/), [`mosaic/`](../../src/app/mosaic/), [`settings/`](../../src/app/settings/), [`crate/[id]/`](../../src/app/crate/[id]/) (public share), [`about/`](../../src/app/about/), [`legal/`](../../src/app/legal/), [`admin/`](../../src/app/admin/).
- **API**: Discogs proxy (`collection`, `collection/fields`, `collection/value`, `collection/instances/...`, `search`, `release/[id]`, **`release/batch`**), auth (`auth/discogs`, `auth/callback`, `auth/check`, `auth/logout`, `auth/clear-data`), crate CRUD under `crates/` (including **`crates/migrate`**), `user/preferences`, `tracks/record`, `tracks/stats`, `build-version`, `image-proxy`, `dashboard/most-crated`, `dashboard/top-tracks`, admin stats + admin user lookup, dynamic OG (`og/crate/[id]`).
- **Root layout**: [`layout.tsx`](../../src/app/layout.tsx) — fonts, metadata defaults, `Providers`, Google Tag Manager.
- **Not found**: [`not-found.tsx`](../../src/app/not-found.tsx) — root 404 for unmatched routes (themed card via [`error-boundary.module.css`](../../src/styles/modules/error-boundary.module.css), **`Go home`** **`Link`**). Single root layout — no experimental **`global-not-found`**.
- **Root error UI**: [`error.tsx`](../../src/app/error.tsx) (under Providers) and segment **`error.tsx`** files share [`ErrorFallbackView`](../../src/app/ErrorFallbackView.tsx) + [`error-boundary.module.css`](../../src/styles/modules/error-boundary.module.css) (centered card, no **`Page`**). [`global-error.tsx`](../../src/app/global-error.tsx) replaces the root layout — own `html`/`body`, no Providers, minimal imports (**`ErrorFallbackView`** — React + **`error-boundary.module.css`** only; **`reportClientFailure`** via dynamic **`import()`** in **`useEffect`** so Turbopack error-boundary chunks do not eagerly load Sentry), theme helper, global CSS only). Dev-only details use an inline localhost hostname check in **`ErrorFallbackView`**. Theme: **`useLayoutEffect`** + [`applyThemeFromStorage()`](../../src/utils/applyThemeFromStorage.ts) on **`global-error`** (uses [`resolveThemeInitAttribute`](../../src/utils/themeAppearance.ts), same rules as generated [`public/theme-init.js`](../../public/theme-init.js); no **`<script>`** — client components cannot execute head scripts in React 19). Unhandled errors also report to Sentry when a DSN is set ([platform.md → Error monitoring](platform.md#error-monitoring-sentry)).
- **Root loading**: [`loading.tsx`](../../src/app/loading.tsx) — provider-free **`PageLoader`** only (Next also mounts it under `/_global-error`). Authenticated shells use segment [`collection/loading.tsx`](../../src/app/collection/loading.tsx) (**[`ReleasesPageLoading`](../../src/components/ReleasesClient/ReleasesPageLoading.component.tsx)**), [`dashboard/loading.tsx`](../../src/app/dashboard/loading.tsx), [`mosaic/loading.tsx`](../../src/app/mosaic/loading.tsx) (**[`AppPageLoading`](../../src/components/AppPageLoading/AppPageLoading.component.tsx)**).

Most feature pages are **client components** (`*Client.tsx`) wrapped by thin server `page.tsx` shells that set metadata and **static-import** the client module (segment **`loading.tsx`** supplies **`AppPageLoading`** during navigation — do **not** wrap `*Client` in **`next/dynamic`**; Turbopack dev breaks lazy client chunks with **“module factory is not available”**). Mosaic still uses [`MosaicClientWrapper`](../../src/components/MosaicClient/MosaicClientWrapper.component.tsx) (`ssr: false` in a client wrapper only).

### [`src/components/`](../../src/components/)

Feature UI: one folder per area (e.g. `Dashboard`, `ReleaseCard`, `StickyHeaderBar`, `PublicAuthLayout`). See [components.md](components.md).

**Public auth shell**: [`PublicAuthLayout`](../../src/components/PublicAuthLayout/PublicAuthLayout.component.tsx) wraps home, about, legal, and public crate pages.

**Authenticated shells**: [`ReleasesClient`](../../src/components/ReleasesClient/ReleasesClient.component.tsx) (primary collection UI), [`DashboardClient`](../../src/components/Dashboard/DashboardClient.component.tsx), [`MosaicClient`](../../src/components/MosaicClient/MosaicClient.component.tsx), [`SettingsClient`](../../src/components/Settings/SettingsClient.component.tsx), [`CratesClient`](../../src/components/Crates/CratesClient.component.tsx) / [`CrateDetailClient`](../../src/components/Crates/CrateDetailClient.component.tsx), [`AdminDashboardClient`](../../src/components/AdminDashboard/AdminDashboardClient.component.tsx).

[`Providers.tsx`](../../src/components/Providers.tsx) wires **QueryClient**, **JotaiProvider**, theme, auth, collection, filters, and view providers for every route. **`PlaybackReleaseClickProvider`**, **`CrateProvider`**, **`CollectionCachePrepGate`** (IndexedDB → React Query as soon as a username or soft-logout **`reconnectUsername`** is known), and **`AuthenticatedCollectionSyncGate`** (`CollectionDataSync` when signed in) are always mounted. Heavy authenticated-only providers (**`ReleasePlaybackProvider`**, **`GlobalPlaybackDock`**) mount via [`AuthenticatedProvidersGate`](../../src/components/AuthenticatedProvidersGate.component.tsx) → [`PlaybackProvidersShell`](../../src/components/PlaybackProvidersShell.component.tsx) when the user is signed in or auth is still checking on a protected route ([`protectedRoutes.ts`](../../src/constants/protectedRoutes.ts)). **`AppToaster`** (Base UI Toast) sits under `ThemeProvider`; session toasts and **`LogoutOverlay`** render inside the gate wrapper. See [patterns.md → Provider stack](patterns.md#provider-stack).

### [`src/atoms/`](../../src/atoms/)

**Jotai** client UI state:
- [`filters.atoms.ts`](../../src/atoms/filters.atoms.ts) — `allReleasesAtom`, filter inputs (`atomWithStorage` → **`filtermydiscogs_filters`**), derived `filteredReleasesAtom`, `filtersDispatchAtom`.
- [`view.atoms.ts`](../../src/atoms/view.atoms.ts) — card / list / random view preference (`atomWithStorage` with **`getOnInit: true`**); client helpers in [`collectionViewModeStorage.ts`](../../src/utils/collectionViewModeStorage.ts) (`readInitialCollectionViewMode`, **`syncCollectionViewCookie`**) and server **`readSsrCollectionView`** ([`readSsrCollectionView.server.ts`](../../src/utils/readSsrCollectionView.server.ts)); **`filtermydiscogs_view`** cookie + generated **`/theme-init.js`** **`data-collection-view`** so **[`collection/loading.tsx`](../../src/app/collection/loading.tsx)** and **`collection/page.tsx`** Suspense SSR the correct **[`ReleasesPageLoading`](../../src/components/ReleasesClient/ReleasesPageLoading.component.tsx)** skeleton; list mode renders [`ReleasesTable`](../../src/components/ReleasesTable/ReleasesTable.component.tsx) on desktop.
- [`JotaiProvider.tsx`](../../src/atoms/JotaiProvider.tsx) — shared store for the app tree.

Prefer **`useFilterAtoms`** / **`useViewAtoms`** in app code. Biome restricts **`useFilters()`** / **`useView()`** outside context modules and tests (see [conventions.md](conventions.md)).

### [`src/context/`](../../src/context/)

Global providers that are **not** Jotai-backed:

| Module                                                               | Role                                                                            |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [`auth.context.tsx`](../../src/context/auth.context.tsx)             | OAuth session (`useReducer`)                                                    |
| [`collection.context.tsx`](../../src/context/collection.context.tsx) | Collection pagination metadata only (`useReducer`); release list lives in Jotai |
| [`crate.context.tsx`](../../src/context/crate.context.tsx)           | Active crate, drawer, mutations (React Query)                                   |
| [`theme.context.tsx`](../../src/context/theme.context.tsx)           | Light/dark/system theme                                                         |
| [`filters.context.tsx`](../../src/context/filters.context.tsx)       | Scope marker; state lives in Jotai                                              |
| [`view.context.tsx`](../../src/context/view.context.tsx)             | Scope marker; state lives in Jotai                                              |

See [patterns.md](patterns.md). **`collection.context.tsx`** holds pagination metadata only (`collection`, `fetchingCollection`, `error`); release lists and filters live in Jotai.

### [`src/constants/`](../../src/constants/)

Topic-specific constants alongside root [`src/constants.ts`](../../src/constants.ts): [`sortValues.ts`](../../src/constants/sortValues.ts) (`SortValues` enum), [`sorting.ts`](../../src/constants/sorting.ts) (sort UI labels), [`storageKeys.ts`](../../src/constants/storageKeys.ts) (shared `localStorage` keys), [`mosaic.ts`](../../src/constants/mosaic.ts), [`collection.ts`](../../src/constants/collection.ts) (adaptive collection page sizes).

### [`src/services/`](../../src/services/)

- [`discogs-oauth.service.ts`](../../src/services/discogs-oauth.service.ts) — server-side OAuth signing and Discogs API calls.
- [`auth.service.ts`](../../src/services/auth.service.ts) — client-side cookie reads and auth URL param parsing.

Details: [discogs.md](discogs.md).

### [`src/api/`](../../src/api/) and [`src/app/api/`](../../src/app/api/)

- **[`src/api/urls.ts`](../../src/api/urls.ts)** — **`api`** object: single front door for client `/api/...` calls.
- **[`src/api/endpoints/`](../../src/api/endpoints/)** — per-domain fetch implementations (`collection.ts`, `crates.ts`, …).
- **[`src/api/helpers.ts`](../../src/api/helpers.ts)** — `fetchOptions`, `fetchResponse` for consistent headers and JSON responses.
- **[`src/api/types.ts`](../../src/api/types.ts)** — re-exports cross-module API types (endpoint-specific shapes stay in `endpoints/*.ts`).
- Route handlers under `src/app/api/` implement authenticated Discogs proxying and crate persistence.

### [`src/hooks/`](../../src/hooks/)

Custom hooks and React Query hooks under [`hooks/queries/`](../../src/hooks/queries/) (reads) and [`hooks/mutations/`](../../src/hooks/mutations/) (writes). Notable feature hooks: [`useCollectionData`](../../src/hooks/useCollectionData.hook.ts), [`useCollectionAnalytics`](../../src/hooks/useCollectionAnalytics.hook.ts), [`useCollectionReset`](../../src/hooks/useCollectionReset.hook.ts), [`useMosaicGenerator`](../../src/hooks/useMosaicGenerator.hook.ts).

### [`src/lib/`](../../src/lib/)

Server utilities: [`discogs-username.ts`](../../src/lib/discogs-username.ts), [`api-helpers.ts`](../../src/lib/api-helpers.ts) (verified OAuth + rate limit), [`private-route-response.ts`](../../src/lib/private-route-response.ts), [`public-crate.server.ts`](../../src/lib/public-crate.server.ts), [`public-stats.server.ts`](../../src/lib/public-stats.server.ts), rate limiting, admin helpers, Prisma client ([`db.ts`](../../src/lib/db.ts)). Network proxy: [`src/proxy.ts`](../../src/proxy.ts) (see [platform.md](platform.md)).

### [`src/utils/`](../../src/utils/)

Pure helpers: filtering, sorting, format/year/style availability, sync helpers, [`imageLoader.ts`](../../src/utils/imageLoader.ts) (mosaic + image proxy).

### [`src/tests/`](../../src/tests/)

Factories (`src/tests/factories/`), test providers, shared mocks.

## Data flow (high level)

### Authenticated collection browsing

1. User completes **Discogs OAuth**; access tokens and username land in **httpOnly / client-readable cookies** (see [discogs.md](discogs.md)).
2. **`AuthProvider`** checks `/api/auth/check` and reads `discogs_username` from cookies.
3. **`useDiscogsCollectionQuery`** (React Query) calls **`api.discogsCollection`** in [`src/api/urls.ts`](../../src/api/urls.ts).
4. **`GET /api/collection`** validates the username, confirms cookie auth matches (case-insensitive), and calls **`discogsOAuthService.getCollection`** with signed OAuth headers.
5. **`useCollectionData`** flattens pages and dispatches **`FiltersActionTypes.SetAllReleases`** after each page so the grid fills incrementally; **`collectionFiltersActiveAtom`** gates in-session filter inputs until the last page (saved prefs are offered via toast on **`/collection`**, not auto-applied). Pagination metadata goes to **`CollectionContext`**. **Filter atoms** derive filtered/sorted lists for the releases table, cards, mosaic, dashboard, and random release.

### Crates

1. Client mutations call **`/api/crates`** route handlers.
2. Handlers use **Prisma** to read/write `Crate` and `CrateRelease` rows scoped by **verified OAuth user ID** from **`getVerifiedUserFromRequestWithRateLimit`**—never the `discogs_user_id` cookie alone ([database.md](database.md)).
3. Public crates expose read-only data at **`/crate/[id]`** via [`src/lib/public-crate.server.ts`](../../src/lib/public-crate.server.ts) (page metadata via [`src/lib/api-helpers.ts`](../../src/lib/api-helpers.ts)).

## Config and quality gates

- **[`next.config.ts`](../../next.config.ts)** — env exposure, Discogs image hosts, CSP/security headers, SVGR, `transpilePackages` for Jest/Faker.
- **[`biome.json`](../../biome.json)** — lint and format rules.
- **[`knip.json`](../../knip.json)** — CI unused export/file detection.
- **[`.fallowrc.jsonc`](../../.fallowrc.jsonc)** — optional Fallow config (agent/ad-hoc analysis; mirrors Knip ignores where practical). See [platform.md](platform.md).
- **[`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)** — PR checks into `staging`, including stacked PRs whose trunk is `staging`: parallel **Unit gates** (`tsc:ci` includes `contract:emit`, `lint:ci`, `lint:css`, handbook sync, `test:ci`, `knip:ci`) and **E2E smoke** (`build:e2e`, `test:e2e:smoke`); full Playwright on push via **`e2e-full.yml`**.

Branching and releases are described in the root [README.md](../../README.md).
