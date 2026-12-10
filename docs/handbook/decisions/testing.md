# Testing: which layer

| If you are testing… | Prefer | Avoid |
| ------------------- | ------ | ----- |
| Component UI + interactions | **`<Name>.spec.tsx`** + **`<Name>.po.tsx`** (mocks in PO); DOM presence via **`toBeInTheDocument()`** after **`getBy*`** — not **`toBeTruthy()`** ([conventions.md → Assertions](../conventions.md#testing)) | `mockApiResponse` inside `.spec.tsx` |
| Hook behavior | **`* .hook.spec.ts`** — mock **`api.*`** in `beforeEach`, flat **`describe`** | Mocking files under `src/hooks/queries/` |
| Pure merge/sort/cache logic | **`src/utils/*.spec.ts`** first (TDD) | Heavy logic only in hook specs |
| App Route Handler | Co-located **`route.spec.ts`** | Component test as API substitute |
| Playback queue / embed contract | Themed **`releasePlayback.context.*.spec.tsx`** + [playback-embed-invariants.md](../playback-embed-invariants.md) | One giant playback spec |
| Full browser journey | **Playwright** + MSW fixture under `e2e/` | Duplicating E2E in Jest |
| New client **`/api/*`** used from UI / Ask / playback | Update **`e2e/`** smoke + MSW ([platform.md → E2E MSW](../platform.md#e2e-msw-register-new-client-api-fetches)) | Jest-only when conventions §9 applies |
| Collection sync side effects | **`includeCollectionSync: false`** + **`SeedCollectionFilters`** when seeding manually | Default **`TestProviders`** sync fighting your seed |
| Cache prep gate | [`CollectionCachePrepGate.spec.tsx`](../../src/components/CollectionCachePrepGate/CollectionCachePrepGate.spec.tsx) — not every PO | Mounting full cache prep in all POs |

Details: [conventions.md → Testing](../conventions.md#testing), [components-testing.md](../components-testing.md), [false-choices.md](false-choices.md).