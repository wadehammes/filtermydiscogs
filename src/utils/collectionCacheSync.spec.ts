import { beforeEach, describe, expect, it } from "@jest/globals";
import { api } from "src/api/urls";
import {
  COLLECTION_CACHE_STALE_MS,
  COLLECTION_CACHE_VALIDATION_TIMEOUT_MS,
  COLLECTION_PAGE_SIZE,
} from "src/constants/collection";
import { DiscogsCollectionQueryKeys } from "src/hooks/queries/querykeys.constants";
import { collectionFactory } from "src/tests/factories/Collection.factory";
import { formatFactory } from "src/tests/factories/Format.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  installMockIndexedDb,
  resetMockIndexedDb,
} from "src/tests/mocks/mockIndexedDb";
import { createTestQueryClient } from "src/tests/utils/testQueryClient";
import {
  clearPersistedCollectionCaches,
  readPersistedCollectionCache,
  writePersistedCollectionCache,
} from "src/utils/collectionCacheStorage";
import {
  ensureCollectionCacheHydrated,
  ensureCollectionCacheValidated,
  hydrateCollectionQueryFromCache,
  patchPersistedCollectionReleaseRating,
  persistCollectionQueryToCache,
  prepareCollectionQueryFromCache,
  resetCollectionCacheReady,
  validatePersistedCollectionCache,
} from "src/utils/collectionCacheSync";
import { COLLECTION_FULL_PAGE_PARAM } from "src/utils/collectionPagination";
import { waitFor } from "test-utils";

jest.mock("src/api/urls", () => ({
  api: {
    discogsCollection: jest.fn(),
  },
}));

const mockFetchDiscogsCollection = jest.mocked(api.discogsCollection);

const buildPersistedCache = (totalItems: number) => {
  const page = collectionFactory.build({}, { totalItems, totalPages: 2 });
  page.pagination.urls.next = "https://example.com/next";
  return {
    pages: [page],
    pageParams: [COLLECTION_FULL_PAGE_PARAM],
    totalItems,
    fetchedAt: Date.now(),
  };
};

describe("collectionCacheSync", () => {
  beforeEach(() => {
    resetMockIndexedDb();
    installMockIndexedDb();
    resetCollectionCacheReady("testuser");
    void clearPersistedCollectionCaches();
    jest.clearAllMocks();
  });

  it("hydrates React Query from persisted cache data", () => {
    const queryClient = createTestQueryClient();
    const cached = buildPersistedCache(1500);

    hydrateCollectionQueryFromCache(queryClient, "testuser", cached);

    expect(
      queryClient.getQueryData(
        DiscogsCollectionQueryKeys.byUsername("testuser"),
      ),
    ).toEqual({
      pages: cached.pages,
      pageParams: cached.pageParams,
    });
  });

  it("returns false when there is no persisted cache to hydrate", async () => {
    const queryClient = createTestQueryClient();

    await expect(
      ensureCollectionCacheHydrated(queryClient, "testuser"),
    ).resolves.toBe(false);
  });

  it("hydrates once and deduplicates concurrent hydrate calls", async () => {
    const queryClient = createTestQueryClient();
    await writePersistedCollectionCache("testuser", buildPersistedCache(1500));

    const [first, second] = await Promise.all([
      ensureCollectionCacheHydrated(queryClient, "testuser"),
      ensureCollectionCacheHydrated(queryClient, "testuser"),
    ]);

    expect(first).toBe(true);
    expect(second).toBe(true);
    expect(
      queryClient.getQueryData(
        DiscogsCollectionQueryKeys.byUsername("testuser"),
      ),
    ).not.toBeUndefined();
  });

  it("validates a cache entry when Discogs total items still match", async () => {
    const queryClient = createTestQueryClient();
    const cached = buildPersistedCache(1500);
    const validationPage = collectionFactory.build({}, { totalItems: 1500 });
    mockFetchDiscogsCollection.mockResolvedValue(validationPage);

    await expect(
      validatePersistedCollectionCache(queryClient, "testuser", cached),
    ).resolves.toBe(true);

    expect(mockFetchDiscogsCollection).toHaveBeenCalledWith({
      username: "testuser",
      page: 1,
      perPage: COLLECTION_PAGE_SIZE,
    });
  });

  it("patches cached basic_information when page-1 validation sees Discogs metadata changes", async () => {
    const queryClient = createTestQueryClient();
    const release = releaseFactory.withDisplayDefaults({
      instance_id: "9001",
      basic_information: {
        formats: [
          formatFactory.build({ name: "CDr", descriptions: ["Album"] }),
        ],
      },
    });
    const page = collectionFactory.build(
      {},
      { releaseCount: 1, totalItems: 1, totalPages: 1 },
    );
    page.releases = [release];
    const cached = {
      pages: [page],
      pageParams: [COLLECTION_FULL_PAGE_PARAM],
      totalItems: 1,
      fetchedAt: Date.now(),
    };

    await writePersistedCollectionCache("testuser", cached);

    const validationPage = collectionFactory.build(
      {},
      { releaseCount: 1, totalItems: 1, totalPages: 1 },
    );
    const liveVinylFormat = formatFactory.build({
      name: "Vinyl",
      descriptions: ['12"', "LP"],
    });
    validationPage.releases = [
      releaseFactory.withDisplayDefaults({
        instance_id: release.instance_id,
        rating: release.rating,
        date_added: release.date_added,
        notes: release.notes,
        basic_information: {
          formats: [liveVinylFormat],
        },
      }),
    ];
    mockFetchDiscogsCollection.mockResolvedValue(validationPage);

    await expect(
      validatePersistedCollectionCache(queryClient, "testuser", cached),
    ).resolves.toBe(true);

    const stored = await readPersistedCollectionCache("testuser");

    expect(stored?.pages[0]?.releases[0]?.basic_information.formats).toEqual([
      liveVinylFormat,
    ]);
  });

  it("treats validation as failed when the count check times out", async () => {
    jest.useFakeTimers();
    const queryClient = createTestQueryClient();
    const cached = buildPersistedCache(1500);
    mockFetchDiscogsCollection.mockImplementation(
      () => new Promise<ReturnType<typeof collectionFactory.build>>(() => {}),
    );

    const validationPromise = validatePersistedCollectionCache(
      queryClient,
      "testuser",
      cached,
    );

    await jest.advanceTimersByTimeAsync(COLLECTION_CACHE_VALIDATION_TIMEOUT_MS);

    await expect(validationPromise).resolves.toBe(false);
    jest.useRealTimers();
  });

  it("clears persisted cache and invalidates React Query when Discogs total items changed", async () => {
    const queryClient = createTestQueryClient();
    const cached = buildPersistedCache(1500);
    hydrateCollectionQueryFromCache(queryClient, "testuser", cached);

    mockFetchDiscogsCollection.mockResolvedValue(
      collectionFactory.build({}, { totalItems: 1501 }),
    );
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");

    await expect(
      validatePersistedCollectionCache(queryClient, "testuser", cached),
    ).resolves.toBe(false);

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: DiscogsCollectionQueryKeys.byUsername("testuser"),
    });
    expect(
      queryClient.getQueryData(
        DiscogsCollectionQueryKeys.byUsername("testuser"),
      ),
    ).not.toBeUndefined();
    invalidateSpy.mockRestore();
  });

  it("hydrates React Query before validation finishes", async () => {
    const queryClient = createTestQueryClient();
    await writePersistedCollectionCache("testuser", buildPersistedCache(1500));

    let resolveValidation:
      | ((value: ReturnType<typeof collectionFactory.build>) => void)
      | undefined;
    mockFetchDiscogsCollection.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveValidation = resolve;
        }),
    );

    const result = await prepareCollectionQueryFromCache(
      queryClient,
      "testuser",
    );

    expect(result.hydratedFromCache).toBe(true);
    expect(
      queryClient.getQueryData(
        DiscogsCollectionQueryKeys.byUsername("testuser"),
      ),
    ).not.toBeUndefined();
    expect(mockFetchDiscogsCollection).toHaveBeenCalledTimes(1);

    resolveValidation?.(collectionFactory.build({}, { totalItems: 1500 }));
    await mockFetchDiscogsCollection.mock.results[0]?.value;
  });

  it("invalidates the collection query in the background when Discogs total items changed", async () => {
    const queryClient = createTestQueryClient();
    await writePersistedCollectionCache("testuser", buildPersistedCache(1500));
    mockFetchDiscogsCollection.mockResolvedValue(
      collectionFactory.build({}, { totalItems: 1501 }),
    );
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");

    const result = await prepareCollectionQueryFromCache(
      queryClient,
      "testuser",
    );

    expect(result.hydratedFromCache).toBe(true);
    expect(
      queryClient.getQueryData(
        DiscogsCollectionQueryKeys.byUsername("testuser"),
      ),
    ).not.toBeUndefined();

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: DiscogsCollectionQueryKeys.byUsername("testuser"),
      });
    });

    invalidateSpy.mockRestore();
  });

  it("invalidates the collection query when persisted cache is older than 24 hours", async () => {
    const queryClient = createTestQueryClient();
    const cached = buildPersistedCache(1500);
    cached.fetchedAt = Date.now() - COLLECTION_CACHE_STALE_MS - 60_000;
    await writePersistedCollectionCache("testuser", cached);
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");

    const result = await prepareCollectionQueryFromCache(
      queryClient,
      "testuser",
    );

    expect(result.hydratedFromCache).toBe(true);
    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: DiscogsCollectionQueryKeys.byUsername("testuser"),
      });
    });
    expect(mockFetchDiscogsCollection).not.toHaveBeenCalled();

    invalidateSpy.mockRestore();
  });

  it("re-hydrates React Query after user-scoped queries are cleared", async () => {
    const queryClient = createTestQueryClient();
    await writePersistedCollectionCache("testuser", buildPersistedCache(1500));
    mockFetchDiscogsCollection.mockResolvedValue(
      collectionFactory.build({}, { totalItems: 1500 }),
    );

    await prepareCollectionQueryFromCache(queryClient, "testuser");
    await mockFetchDiscogsCollection.mock.results[0]?.value;
    queryClient.removeQueries({
      queryKey: DiscogsCollectionQueryKeys.byUsername("testuser"),
    });
    resetCollectionCacheReady("testuser");

    const result = await prepareCollectionQueryFromCache(
      queryClient,
      "testuser",
    );

    expect(result.hydratedFromCache).toBe(true);
    expect(
      queryClient.getQueryData(
        DiscogsCollectionQueryKeys.byUsername("testuser"),
      ),
    ).not.toBeUndefined();

    await waitFor(() => {
      expect(mockFetchDiscogsCollection).toHaveBeenCalledTimes(2);
    });
    await mockFetchDiscogsCollection.mock.results[1]?.value;
  });

  it("deduplicates concurrent validate calls", async () => {
    const queryClient = createTestQueryClient();
    await writePersistedCollectionCache("testuser", buildPersistedCache(1500));
    mockFetchDiscogsCollection.mockResolvedValue(
      collectionFactory.build({}, { totalItems: 1500 }),
    );

    const [first, second] = await Promise.all([
      ensureCollectionCacheValidated(queryClient, "testuser"),
      ensureCollectionCacheValidated(queryClient, "testuser"),
    ]);

    expect(first).toBe(true);
    expect(second).toBe(true);
    expect(mockFetchDiscogsCollection).toHaveBeenCalledTimes(1);
  });

  it("deduplicates concurrent prepareCollectionQueryFromCache calls", async () => {
    const queryClient = createTestQueryClient();
    await writePersistedCollectionCache("testuser", buildPersistedCache(1500));
    mockFetchDiscogsCollection.mockResolvedValue(
      collectionFactory.build({}, { totalItems: 1500 }),
    );

    const [first, second] = await Promise.all([
      prepareCollectionQueryFromCache(queryClient, "testuser"),
      prepareCollectionQueryFromCache(queryClient, "testuser"),
    ]);

    expect(first).toEqual(second);
    expect(first.hydratedFromCache).toBe(true);
    expect(mockFetchDiscogsCollection).toHaveBeenCalledTimes(1);
    await mockFetchDiscogsCollection.mock.results[0]?.value;
  });

  it("persists loaded query pages to IndexedDB", async () => {
    const page = collectionFactory.build(
      {},
      { totalItems: 2200, totalPages: 22 },
    );
    page.pagination.urls.next = "";

    await persistCollectionQueryToCache(
      "testuser",
      [page],
      [COLLECTION_FULL_PAGE_PARAM],
    );

    const stored = await readPersistedCollectionCache("testuser");

    expect(stored?.totalItems).toBe(2200);
    expect(stored?.pages).toHaveLength(1);
  });

  it("skips persisting when pages or totals are missing", async () => {
    await persistCollectionQueryToCache("testuser", [], []);
    await persistCollectionQueryToCache(
      "testuser",
      [
        {
          ...collectionFactory.build(),
          pagination: {
            ...collectionFactory.build().pagination,
            items: Number.NaN,
          },
        },
      ],
      [COLLECTION_FULL_PAGE_PARAM],
    );

    const stored = await readPersistedCollectionCache("testuser");

    expect(stored).toBeNull();
  });

  it("patches a personal rating in the persisted collection cache", async () => {
    const release = releaseFactory.withResourceUrl(249504, { rating: 0 });
    const page = collectionFactory.build(
      {},
      { releaseCount: 1, totalPages: 1 },
    );
    page.releases = [release];

    await writePersistedCollectionCache("testuser", {
      pages: [page],
      pageParams: [COLLECTION_FULL_PAGE_PARAM],
      totalItems: 1,
      fetchedAt: Date.now(),
    });

    await patchPersistedCollectionReleaseRating("testuser", 249504, 5);

    const stored = await readPersistedCollectionCache("testuser");

    expect(stored?.pages[0]?.releases[0]?.rating).toBe(5);
  });
});
