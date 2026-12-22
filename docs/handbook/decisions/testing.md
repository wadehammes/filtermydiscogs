# Testing: which layer

## Non-negotiables (behavior and outcomes)

These apply to **all** Jest and Playwright work — component PO specs, hook specs, route specs, and e2e. They sit alongside TDD and the [conventions → Testing](../conventions.md#testing) chapter (especially **Behavior first**).

| Rule | Do | Never |
| ---- | -- | ----- |
| **Fix the product when the spec is right** | When a new or **strengthened** test asserts user-visible behavior (`userEvent`, roles, labels, copy, callbacks, navigation, API contract) and fails for the right reason, **fix production** (or fix test setup/mocks) in the **same PR** | Weaken or delete assertions, swap to `data-testid` mount smoke, or assert implementation trivia so a broken interaction stays green |
| **Tests prove outcomes, not self-consistency** | A spec should **fail** if you ship the wrong interaction while keeping internal wiring unchanged | Specs that only mirror private helpers, child stub presence, or the same matrix already owned in **`src/utils/*.spec.ts`** |
| **Red means the right layer** | Distinguish bad PO setup / missing MSW from wrong product behavior before editing assertions | “Make it pass” without deciding whether the bug is in app code or the test |

**User-visible behavior** (rhythm-app parity): API mocks live in **`.po.tsx`**; the **`.spec.tsx`** drives **`userEvent`** and asserts what a user sees or gets after the action. UI integration that depends on real overlays (filters drawer, portaled menus) is tested in the **same layout tree production uses** — see [components-testing.md → User behavior vs green wiring](../components-testing.md).

**Numbered handbook item:** [conventions → Non-negotiables §10](../conventions.md#non-negotiables-substantive-work-and-agents) (agents read [non-negotiables.md → Tests](../non-negotiables.md#tests) first).

**Scheduled test-coverage automation** ([test-coverage.md](../../.cursor/automations/test-coverage.md)): backfill gaps with the same outcome bar—prefer component, route, and hook specs that encode what users and clients experience. A red backfill test is a bug signal, not an invitation to edit the spec until CI is green.

---

| If you are testing… | Prefer | Avoid |
| ------------------- | ------ | ----- |
| Component UI + interactions | **`<Name>.spec.tsx`** + **`<Name>.po.tsx`** (mocks in PO); DOM presence via **`toBeInTheDocument()`** after **`getBy*`** — not **`toBeTruthy()`** ([conventions.md → Assertions](../conventions.md#testing)) | `mockApiResponse` inside `.spec.tsx` |
| Hook behavior | **`* .hook.spec.ts`** — mock **`api.*`** in `beforeEach`, flat **`describe`** | Mocking files under `src/hooks/queries/` |
| Pure merge/sort/cache logic | **`src/utils/*.spec.ts`** first (TDD) | Heavy logic only in hook specs |
| App Route Handler | Co-located **`route.spec.ts`** | Component test as API substitute |
| Playback queue / embed contract | Themed **`releasePlayback.context.*.spec.tsx`** + [playback-embed-invariants.md](../playback-embed-invariants.md) | One giant playback spec |
| Full browser journey | **Playwright** + MSW fixture under `e2e/`; pair the flow in [user-touchpoints.md](../user-touchpoints.md) | Duplicating E2E in Jest |
| New client **`/api/*`** used from UI / Ask / playback | Update **`e2e/`** smoke + MSW ([platform.md → E2E MSW](../platform.md#e2e-msw-register-new-client-api-fetches)) | Jest-only when conventions §9 applies |
| Collection sync side effects | **`includeCollectionSync: false`** + **`SeedCollectionFilters`** when seeding manually | Default **`TestProviders`** sync fighting your seed |
| Cache prep gate | [`CollectionCachePrepGate.spec.tsx`](../../src/components/CollectionCachePrepGate/CollectionCachePrepGate.spec.tsx) — not every PO | Mounting full cache prep in all POs |

Details: [conventions.md → Testing](../conventions.md#testing), [components-testing.md](../components-testing.md), [false-choices.md](false-choices.md).