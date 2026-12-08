# Data, cache, and persistence

Choose **where truth lives** and **how writes propagate**. Storage map: [data-storage.md](../data-storage.md).

| If you need… | Use | Not |
| ------------ | --- | --- |
| Fast collection after re-login | **`CollectionCachePrepGate`** → IndexedDB validate → hydrate React Query ([`useCollectionCacheReady`](../../src/hooks/useCollectionCacheReady.hook.ts)) | Standalone client array bypassing Query |
| Username for cache prep | [`resolveCollectionCacheUsername`](../../src/utils/resolveCollectionCacheUsername.ts) (session or soft-logout **`reconnectUsername`**) | Cookie display name only |
| Personal note/rating write | Optimistic **`setQueryData`** + [`patchPersistedCollectionRelease*`](../../src/utils/collectionCacheSync.ts) on IndexedDB | **`invalidateQueries`** on infinite collection |
| Release detail community stats after rating | **`api.discogsRelease`** with **`bypassCache: true`** + [`mergeReleaseDetailWhenRefetchedCommunityIsStale`](../../src/utils/releaseDisplay.ts) | Blocking **`cancelQueries`** on collection fetch |
| Set-list / Ask candidate catalog | [`resolveCollectionCommandSetListCatalogSource`](../../src/utils/collectionCommandSetListCatalogSource.ts) — prefer larger IndexedDB cache over in-memory **`allReleases`** when richer | **`allReleases`** slice only |
| New client-only preference key | Constant in [`storageKeys.ts`](../../src/constants/storageKeys.ts) | Inline string in component |
| Durable account prefs (theme, filters, playback toggles) | Prisma **`User.preferences`** when product requires server copy | Duplicate ad-hoc keys without checklist in [data-storage.md](../data-storage.md) |
| Clear account | **`api.clearData`** + [`useClearAllUserData`](../../src/hooks/useClearAllUserData.hook.ts) | Manual cookie clear only |

Details: [discogs.md → IndexedDB](../discogs.md), [feature-guides/collection-command-palette.md](../feature-guides/collection-command-palette.md), [patterns.md → React Query](../patterns.md#react-query).