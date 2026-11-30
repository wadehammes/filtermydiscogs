import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { api } from "src/api/urls";
import {
  COLLECTION_CACHE_STALE_MS,
  COLLECTION_CACHE_VALIDATION_TIMEOUT_MS,
  COLLECTION_PAGE_SIZE,
} from "src/constants/collection";
import { DiscogsCollectionQueryKeys } from "src/hooks/queries/querykeys.constants";
import type { DiscogsCollection, DiscogsRelease } from "src/types";
import {
  clearPersistedCollectionCache,
  type PersistedCollectionCache,
  readPersistedCollectionCache,
  writePersistedCollectionCache,
} from "src/utils/collectionCacheStorage";
import { persistCollectionItemCount } from "src/utils/collectionItemCountStorage";
import type { CollectionPageParam } from "src/utils/collectionPagination";
import {
  mergeLiveCollectionPageBasicInformationIntoPages,
  patchCollectionPagesReleaseByInstanceId,
} from "src/utils/collectionReleaseLookup";
import { parseReleaseId } from "src/utils/releaseNotes";

const cacheLoadPromises = new Map<
  string,
  Promise<PersistedCollectionCache | null>
>();
const preparePromises = new Map<
  string,
  Promise<CollectionCachePrepareResult>
>();
const validatePromises = new Map<string, Promise<boolean>>();
const backgroundRevalidationPromises = new Map<string, Promise<void>>();
export interface CollectionCachePrepareResult {
  hydratedFromCache: boolean;
}
const normalizeCollectionCacheUsername = (username: string): string => {
  return username.trim().toLowerCase();
};
const loadPersistedCollectionCache = (
  username: string,
): Promise<PersistedCollectionCache | null> => {
  const cacheKey = normalizeCollectionCacheUsername(username);
  if (cacheLoadPromises.has(cacheKey)) {
    const existing = cacheLoadPromises.get(cacheKey);
    if (existing !== undefined) {
      return existing;
    }
  }
  const promise = readPersistedCollectionCache(username);
  cacheLoadPromises.set(cacheKey, promise);
  return promise;
};
export const resetCollectionCacheReady = (username: string): void => {
  const cacheKey = normalizeCollectionCacheUsername(username);
  cacheLoadPromises.delete(cacheKey);
  preparePromises.delete(cacheKey);
  validatePromises.delete(cacheKey);
  backgroundRevalidationPromises.delete(cacheKey);
};
export const hydrateCollectionQueryFromCache = (
  queryClient: QueryClient,
  username: string,
  cached: PersistedCollectionCache,
): void => {
  const data: InfiniteData<DiscogsCollection, CollectionPageParam> = {
    pages: cached.pages,
    pageParams: cached.pageParams,
  };
  queryClient.setQueryData(
    DiscogsCollectionQueryKeys.byUsername(username),
    data,
  );
};
const withCollectionCacheValidationTimeout = async <T>(
  promise: Promise<T>,
): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error("Collection cache validation timed out"));
        }, COLLECTION_CACHE_VALIDATION_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
};
export const validatePersistedCollectionCache = async (
  queryClient: QueryClient,
  username: string,
  cached: PersistedCollectionCache,
): Promise<boolean> => {
  try {
    const page = await withCollectionCacheValidationTimeout(
      api.discogsCollection({
        username,
        page: 1,
        perPage: COLLECTION_PAGE_SIZE,
      }),
    );
    persistCollectionItemCount(username, page.pagination.items);
    if (page.pagination.items === cached.totalItems) {
      const { pages, updated } =
        mergeLiveCollectionPageBasicInformationIntoPages(cached.pages, page);
      if (updated) {
        cached.pages = pages;
        await writePersistedCollectionCache(username, {
          ...cached,
          fetchedAt: Date.now(),
        });
      }
      return true;
    }
  } catch {
    return false;
  }
  await clearPersistedCollectionCache(username);
  resetCollectionCacheReady(username);
  await queryClient.invalidateQueries({
    queryKey: DiscogsCollectionQueryKeys.byUsername(username),
  });
  return false;
};
const isPersistedCollectionCacheStaleByAge = (
  cached: PersistedCollectionCache,
): boolean => Date.now() - cached.fetchedAt >= COLLECTION_CACHE_STALE_MS;
const scheduleBackgroundCollectionCacheRevalidation = (
  queryClient: QueryClient,
  username: string,
  cached: PersistedCollectionCache,
): void => {
  const cacheKey = normalizeCollectionCacheUsername(username);
  if (backgroundRevalidationPromises.has(cacheKey)) {
    return;
  }
  const promise = (async (): Promise<void> => {
    if (isPersistedCollectionCacheStaleByAge(cached)) {
      await queryClient.invalidateQueries({
        queryKey: DiscogsCollectionQueryKeys.byUsername(username),
      });
      return;
    }
    await ensureCollectionCacheValidated(queryClient, username);
  })().finally(() => {
    backgroundRevalidationPromises.delete(cacheKey);
  });
  backgroundRevalidationPromises.set(cacheKey, promise);
  void promise;
};
export const prepareCollectionQueryFromCache = async (
  queryClient: QueryClient,
  username: string,
): Promise<CollectionCachePrepareResult> => {
  const cacheKey = normalizeCollectionCacheUsername(username);
  const queryKey = DiscogsCollectionQueryKeys.byUsername(username);
  const existingQueryData = queryClient.getQueryData(queryKey);
  if (existingQueryData) {
    return {
      hydratedFromCache: true,
    };
  }
  if (preparePromises.has(cacheKey)) {
    const inFlight = preparePromises.get(cacheKey);
    if (inFlight !== undefined) {
      return inFlight;
    }
  }
  const promise = (async (): Promise<CollectionCachePrepareResult> => {
    const cached = await loadPersistedCollectionCache(username);
    if (!cached) {
      return {
        hydratedFromCache: false,
      };
    }
    hydrateCollectionQueryFromCache(queryClient, username, cached);
    scheduleBackgroundCollectionCacheRevalidation(
      queryClient,
      username,
      cached,
    );
    return {
      hydratedFromCache: true,
    };
  })().finally(() => {
    preparePromises.delete(cacheKey);
  });
  preparePromises.set(cacheKey, promise);
  return promise;
};
export const ensureCollectionCacheHydrated = async (
  queryClient: QueryClient,
  username: string,
): Promise<boolean> => {
  const cached = await loadPersistedCollectionCache(username);
  if (!cached) {
    return false;
  }
  hydrateCollectionQueryFromCache(queryClient, username, cached);
  return true;
};
export const ensureCollectionCacheValidated = async (
  queryClient: QueryClient,
  username: string,
): Promise<boolean> => {
  const cacheKey = normalizeCollectionCacheUsername(username);
  if (validatePromises.has(cacheKey)) {
    const existing = validatePromises.get(cacheKey);
    if (existing !== undefined) {
      return existing;
    }
  }
  const promise = (async () => {
    const cached = await loadPersistedCollectionCache(username);
    if (!cached) {
      return false;
    }
    return validatePersistedCollectionCache(queryClient, username, cached);
  })().finally(() => {
    validatePromises.delete(cacheKey);
  });
  validatePromises.set(cacheKey, promise);
  return promise;
};
export const persistCollectionQueryToCache = async (
  username: string,
  pages: DiscogsCollection[],
  pageParams: CollectionPageParam[],
): Promise<void> => {
  if (pages.length === 0 || pageParams.length === 0) {
    return;
  }
  const lastPage = pages.at(-1);
  const totalItems = lastPage?.pagination?.items;
  if (typeof totalItems !== "number" || !Number.isFinite(totalItems)) {
    return;
  }
  await writePersistedCollectionCache(username, {
    pages,
    pageParams,
    totalItems,
    fetchedAt: Date.now(),
  });
};
export const patchCollectionPagesReleaseRating = (
  pages: DiscogsCollection[],
  releaseId: number,
  rating: number,
): DiscogsCollection[] => {
  return pages.map((page) => ({
    ...page,
    releases: page.releases.map((release) =>
      parseReleaseId(release) === releaseId
        ? {
            ...release,
            rating,
          }
        : release,
    ),
  }));
};
export const patchCollectionQueryReleaseRating = (
  data: InfiniteData<DiscogsCollection, CollectionPageParam> | undefined,
  releaseId: number,
  rating: number,
): InfiniteData<DiscogsCollection, CollectionPageParam> | undefined => {
  if (!data) {
    return data;
  }
  return {
    ...data,
    pages: patchCollectionPagesReleaseRating(data.pages, releaseId, rating),
  };
};
export const patchPersistedCollectionReleaseRating = async (
  username: string,
  releaseId: number,
  rating: number,
): Promise<void> => {
  const cached = await readPersistedCollectionCache(username);
  if (!cached) {
    return;
  }
  await writePersistedCollectionCache(username, {
    ...cached,
    pages: patchCollectionPagesReleaseRating(cached.pages, releaseId, rating),
    fetchedAt: Date.now(),
  });
};
export const patchCollectionQueryReleaseNotes = (
  data: InfiniteData<DiscogsCollection, CollectionPageParam> | undefined,
  instanceId: string,
  notes: DiscogsRelease["notes"],
): InfiniteData<DiscogsCollection, CollectionPageParam> | undefined => {
  if (!data) {
    return data;
  }
  return {
    ...data,
    pages: patchCollectionPagesReleaseByInstanceId(data.pages, instanceId, {
      notes: notes ?? [],
    }),
  };
};
export const patchPersistedCollectionReleaseNotes = async (
  username: string,
  instanceId: string,
  notes: DiscogsRelease["notes"],
): Promise<void> => {
  const cached = await readPersistedCollectionCache(username);
  if (!cached) {
    return;
  }
  await writePersistedCollectionCache(username, {
    ...cached,
    pages: patchCollectionPagesReleaseByInstanceId(cached.pages, instanceId, {
      notes: notes ?? [],
    }),
    fetchedAt: Date.now(),
  });
};
