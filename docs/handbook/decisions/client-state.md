# Client state and data

**Three layers (not interchangeable):** **Jotai** or **Context/`useState`** for client UI; **React Query** only for **server-backed** data from our API. The usual mistake is a new **context** tree for filters—not “Jotai instead of Query.”

| If you need… | Use | Not |
| ------------ | --- | --- |
| Filters, view mode, derived release lists on the client | **Jotai** ([`src/atoms/`](../../src/atoms/), [`useFilterAtoms`](../../src/hooks/useFilterAtoms.hook.ts) / [`useViewAtoms`](../../src/hooks/useViewAtoms.hook.ts)) | **Context** / prop drilling for high-churn collection UI |
| OAuth session, theme, collection **pagination metadata** | **Context + `useReducer`** | Jotai for session lifecycle |
| One-off local UI (single component, not shared) | **`useState`** in the component | Global atom or provider |
| Crates/playlists/prefs/release detail from the server | **React Query** in [`src/hooks/queries/`](../../src/hooks/queries/) + [`src/hooks/mutations/`](../../src/hooks/mutations/) | Jotai or context holding server payloads |
| Crate drawer, active crate, layout mutations | **`CrateProvider`** + React Query | Local crate copies without invalidation |
| Many subscribers to UI-only derived state | **Jotai atoms** | New context for every toggle |
| Persisted filter/view prefs on the client | **`atomWithStorage`** + [`storageKeys.ts`](../../src/constants/storageKeys.ts) | Ad-hoc `localStorage` keys |
| Cross-device filter/view/theme prefs | **`User.preferences`** + [`POST /api/user/preferences`](../../src/app/api/user/preferences/route.ts) | Client-only storage when product requires sync |

Details: [patterns.md → Provider stack](../patterns.md#provider-stack), [feature-guides/client-state.md](../feature-guides/client-state.md), [data-and-cache.md](data-and-cache.md).

## Crates and playlists

| If you need… | Use | Not |
| ------------ | --- | --- |
| Create/update crate, layout DnD, active crate | **`useCrate()`** actions (`updateCrate`, `updateCrateLayout`, …) | **`useCrateMutations`** directly in components |
| High-churn crate ids / active release list | **`useCrateState()`** | Full **`useCrate()`** when only actions are needed |
| Stable handlers (menus, DnD) | **`useCrateActions()`** | Re-rendering on every crate list refresh |
| Invalidate crate queries | [`crateQueryFilterKey`](../../src/lib/crateQueryFilterKey.ts) with **`CrateQueryKeys.*`** | Optional id segments ending in **`undefined`** |

Details: [patterns.md → Crates](../patterns.md#crates), [database.md](../database.md).