# False choices (agents)

Common **either/or** misreads — both sides are often correct for **different** layers. Pair with the topic file for detail.

| If you assumed… | Correct split |
| --------------- | ------------- |
| **Jotai *or* React Query** for collection filters / view | **Jotai *or* context/`useState`** on the client ([client-state.md](client-state.md)); **React Query** only for server-backed API data |
| Mock **`useQuery`** / files under `src/hooks/queries/` in feature specs | Mock **`api.*`**; let query hooks run in **`TestProviders`** ([testing.md](testing.md)) |
| New **`useFooQuery.hook.spec.ts`** under `queries/` | **`src/hooks/useFoo.hook.spec.ts`** (call site) or **`route.spec.ts`** (HTTP)—not thin wrapper specs in `queries/` |
| **`mockApiResponse`** inside **`.spec.tsx`** | Mocks in **`<Name>.po.tsx`** **`setupMocks()`** only |
| **Fallow *or* Knip** for dead code | **Knip** = CI gate (`pnpm knip:ci`); **Fallow** = optional audit ([platform.md → Fallow vs Knip](../platform.md#fallow-vs-knip)) |
| Trust **cookie** user id on private routes | **Verified OAuth identity** via route helpers ([api-and-auth.md](api-and-auth.md)) |
| **MSW** in Jest component tests for `/api/*` | **`api.*`** stubs in POs/hooks; **Playwright + MSW** for E2E ([testing.md](testing.md)) |
| **Context + reducer *or* React Query** for every global concern | Often **all three** in one flow: context/reducer (session), Query (server), Jotai (high-churn UI)—[client-state.md](client-state.md) |
| **IndexedDB *or* React Query** for collection | **Both**: IDB hydrates the infinite query; do not maintain a parallel in-memory collection ([data-and-cache.md](data-and-cache.md)) |
| **`invalidateQueries`** after note/rating save | **Optimistic patch** + IndexedDB patch on the collection key—no full refetch ([data-and-cache.md](data-and-cache.md)) |
| **`useCrateMutations`** in a component | **`useCrate()`** / **`useCrateActions()`** actions from **`CrateProvider`** ([client-state.md#crates-and-playlists](client-state.md#crates-and-playlists)) |
| **`next/dynamic`** on `*Client` imported from `page.tsx` | **Static import**; lazy **in-tree** chunks via **`createClientLazyComponent`** ([app-router-and-rendering.md](app-router-and-rendering.md)) |
| **`createPortal` in `BrowserOnly` children props** | **Nested** component that portals **after** the browser gate ([app-router-and-rendering.md](app-router-and-rendering.md)) |
| **`usePathname`** for auth/playback gate at render | **`PathnameContext`** / **`useAuthenticatedGatePathname`** during transitions ([app-router-and-rendering.md](app-router-and-rendering.md)) |
| **`z.coerce`** on RHF fields | Plain **`z.boolean()`** / strings + **`zodResolver`** or **`zodFormResolver`** ([forms.md](forms.md)) |
| **Raw `fetch('/api/…')`** in a component | **`api.*`** from hooks or endpoints — except routes listed in [api-routes.md § without `api.*`](../api-routes.md#routes-without-a-api-wrapper) ([api-and-auth.md](api-and-auth.md)) |
| **Handbook *or* skills** | **Handbook** canonical; **one skill** when [llms.md](../llms.md) routes there |