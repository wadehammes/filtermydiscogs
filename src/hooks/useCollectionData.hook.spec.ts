import { beforeEach, describe, expect, it } from "@jest/globals";
import { useAtomValue } from "jotai";
import { ApiFetchError } from "src/api/apiFetchError";
import { api } from "src/api/urls";
import { allReleasesAtom } from "src/atoms/filters.atoms";
import {
  COLLECTION_FIRST_PAGE_SIZE,
  COLLECTION_PAGE_SIZE,
} from "src/constants/collection";
import { ANALYTICS_CONSENT_STORAGE_KEY } from "src/constants/storageKeys";
import { useCollectionContext } from "src/context/collection.context";
import { DiscogsCollectionQueryKeys } from "src/hooks/queries/querykeys.constants";
import { resetCollectionCacheReady } from "src/hooks/useCollectionCacheReady.hook";
import {
  useCollectionData,
  useCollectionLoadState,
} from "src/hooks/useCollectionData.hook";
import { DISCOGS_UPSTREAM_UNAVAILABLE_MESSAGE } from "src/lib/discogs-api-error";
import { authStatusFactory } from "src/tests/factories/AuthStatus.factory";
import { collectionFactory } from "src/tests/factories/Collection.factory";
import { crateMutationSuccessFactory } from "src/tests/factories/CrateMutationSuccess.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import {
  installMockIndexedDb,
  resetMockIndexedDb,
} from "src/tests/mocks/mockIndexedDb";
import { setDocumentCookieForTests } from "src/tests/utils/documentCookie";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { createTestQueryClient } from "src/tests/utils/testQueryClient";
import {
  clearPersistedCollectionCaches,
  readPersistedCollectionCache,
  writePersistedCollectionCache,
} from "src/utils/collectionCacheStorage";
import { persistCollectionItemCount } from "src/utils/collectionItemCountStorage";
import { COLLECTION_FULL_PAGE_PARAM } from "src/utils/collectionPagination";
import { toast } from "src/utils/toast";
import { act, renderFeatureHook, waitFor } from "test-utils";

jest.mock("src/api/urls", () => ({
  api: {
    checkAuth: jest.fn(),
    discogsCollection: jest.fn(),
    syncCrates: jest.fn(),
  },
}));

jest.mock("src/utils/toast", () => ({
  toast: {
    success: jest.fn(),
    dismiss: jest.fn(),
  },
}));

const mockCheckAuth = jest.mocked(api.checkAuth);
const mockFetchDiscogsCollection = jest.mocked(api.discogsCollection);
const mockSyncCrates = jest.mocked(api.syncCrates);
const mockToastSuccess = jest.mocked(toast.success);

const buildSinglePageCollection = (releaseCount: number) => {
  const page = collectionFactory.build(
    {},
    { page: 1, totalPages: 1, releaseCount, totalItems: releaseCount },
  );
  page.pagination.per_page = COLLECTION_FIRST_PAGE_SIZE;
  page.pagination.urls.next = "";
  return page;
};

const buildBootstrapCollection = (releaseCount: number) => {
  const page = collectionFactory.build(
    {},
    { page: 1, totalPages: 3, releaseCount },
  );
  page.pagination.per_page = COLLECTION_FIRST_PAGE_SIZE;
  page.pagination.urls.next =
    "https://api.discogs.com/users/testuser/collection/folders/0/releases?page=2&per_page=50";
  return page;
};

const buildFullCollectionPage = (releaseCount: number) => {
  const page = collectionFactory.build(
    {},
    { page: 1, totalPages: 2, releaseCount },
  );
  page.pagination.per_page = COLLECTION_PAGE_SIZE;
  page.pagination.urls.next = "";
  return page;
};

const buildCachedCollection = (releaseCount: number) => {
  const releases = releaseFactory.buildList(releaseCount);
  const page = collectionFactory.build({}, { totalItems: releaseCount });
  page.releases = releases;
  page.pagination.per_page = COLLECTION_PAGE_SIZE;
  page.pagination.urls.next = "";
  return page;
};

describe("useCollectionData", () => {
  beforeEach(() => {
    resetMockIndexedDb();
    installMockIndexedDb();
    resetCollectionCacheReady("testuser");
    void clearPersistedCollectionCaches();
    localStorage.clear();
    setDocumentCookieForTests("");
    jest.clearAllMocks();
    mockCheckAuth.mockReset();
    mockFetchDiscogsCollection.mockReset();
    mockSyncCrates.mockResolvedValue(crateMutationSuccessFactory.sync(0));
  });

  it("loads releases from the collection API into filter state", async () => {
    const page = buildSinglePageCollection(3);
    mockApiResponse(true, mockFetchDiscogsCollection, page, new Error("fail"));

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useAtomValue(allReleasesAtom);
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(result.current).toHaveLength(3);
    });
  });

  it("does not reload releases when the collection response is unchanged", async () => {
    const page = buildSinglePageCollection(3);
    mockApiResponse(true, mockFetchDiscogsCollection, page, new Error("fail"));

    const { rerender, result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useAtomValue(allReleasesAtom);
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(result.current).toHaveLength(3);
    });

    const callsAfterLoad = mockFetchDiscogsCollection.mock.calls.length;

    act(() => {
      rerender();
    });

    expect(result.current).toHaveLength(3);
    expect(mockFetchDiscogsCollection.mock.calls.length).toBe(callsAfterLoad);
  });

  it("updates collection context when a later page replaces the bootstrap page", async () => {
    const bootstrap = buildBootstrapCollection(2);
    const fullPage = buildFullCollectionPage(4);

    mockFetchDiscogsCollection
      .mockResolvedValueOnce(bootstrap)
      .mockResolvedValue(fullPage);

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useCollectionContext().state.collection;
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(result.current?.releases).toHaveLength(4);
    });
  });

  it("clears a page fetch error while later collection pages are still loading", async () => {
    persistCollectionItemCount("testuser", 250);
    const page1 = collectionFactory.build(
      {},
      {
        page: 1,
        totalPages: 3,
        releaseCount: 2,
        totalItems: 250,
        username: "testuser",
      },
    );
    page1.pagination.per_page = COLLECTION_PAGE_SIZE;
    const page2 = collectionFactory.build(
      {},
      {
        page: 2,
        totalPages: 3,
        releaseCount: 2,
        totalItems: 250,
        username: "testuser",
      },
    );
    page2.pagination.per_page = COLLECTION_PAGE_SIZE;
    const page3 = collectionFactory.build(
      {},
      {
        page: 3,
        totalPages: 3,
        releaseCount: 2,
        totalItems: 250,
        username: "testuser",
      },
    );
    page3.pagination.per_page = COLLECTION_PAGE_SIZE;
    page3.pagination.urls.next = "";

    let releasePage3: (page: typeof page3) => void = () => {};
    const page3Gate = new Promise<typeof page3>((resolve) => {
      releasePage3 = resolve;
    });

    mockFetchDiscogsCollection
      .mockResolvedValueOnce(page1)
      .mockRejectedValueOnce(new Error("Failed to fetch collection"))
      .mockResolvedValueOnce(page2)
      .mockImplementationOnce(() => page3Gate);

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return {
          error: useCollectionContext().state.error,
          fetchingCollection: useCollectionContext().state.fetchingCollection,
          isLoading: useCollectionLoadState().isLoading,
          releaseCount: useAtomValue(allReleasesAtom).length,
        };
      },
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(4);
      expect(result.current.fetchingCollection).toBe(false);
      expect(result.current.isLoading).toBe(true);
      expect(result.current.error).toBeNull();
    });

    act(() => {
      releasePage3(page3);
    });

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(6);
      expect(result.current.fetchingCollection).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  it("persists the collection to IndexedDB after a fresh full load", async () => {
    const page = buildSinglePageCollection(3);
    mockApiResponse(true, mockFetchDiscogsCollection, page, new Error("fail"));

    renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });
      },
      { includeCollectionSync: false },
    );

    await waitFor(async () => {
      const stored = await readPersistedCollectionCache("testuser");
      expect(stored?.totalItems).toBe(page.pagination.items);
    });
  });

  it("persists collection data after a validated cache hit", async () => {
    const cachedPage = buildCachedCollection(2);
    const initialFetchedAt = Date.now() - 60_000;
    await writePersistedCollectionCache("testuser", {
      pages: [cachedPage],
      pageParams: [COLLECTION_FULL_PAGE_PARAM],
      totalItems: cachedPage.pagination.items,
      fetchedAt: initialFetchedAt,
    });

    mockFetchDiscogsCollection.mockResolvedValue(
      collectionFactory.build({}, { totalItems: cachedPage.pagination.items }),
    );

    renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });
      },
      { includeCollectionSync: false },
    );

    await waitFor(async () => {
      const stored = await readPersistedCollectionCache("testuser");
      expect(stored?.fetchedAt).toBeGreaterThan(initialFetchedAt);
    });
  });

  it("refetches on the same visit when Discogs collection size changed", async () => {
    const stalePage = buildCachedCollection(2);
    const freshPage = buildSinglePageCollection(3);
    await writePersistedCollectionCache("testuser", {
      pages: [stalePage],
      pageParams: [COLLECTION_FULL_PAGE_PARAM],
      totalItems: stalePage.pagination.items,
      fetchedAt: Date.now(),
    });

    mockFetchDiscogsCollection
      .mockResolvedValueOnce(
        collectionFactory.build({}, { totalItems: freshPage.pagination.items }),
      )
      .mockResolvedValue(freshPage);

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useAtomValue(allReleasesAtom);
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(result.current).toHaveLength(3);
    });

    expect(mockFetchDiscogsCollection.mock.calls.length).toBeGreaterThan(1);
  });

  it("runs automatic crate sync once after a validated cache hit", async () => {
    const cachedPage = buildCachedCollection(2);
    await writePersistedCollectionCache("testuser", {
      pages: [cachedPage],
      pageParams: [COLLECTION_FULL_PAGE_PARAM],
      totalItems: cachedPage.pagination.items,
      fetchedAt: Date.now(),
    });

    mockFetchDiscogsCollection.mockResolvedValue(
      collectionFactory.build({}, { totalItems: cachedPage.pagination.items }),
    );
    mockSyncCrates.mockResolvedValue(crateMutationSuccessFactory.sync(2));

    renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });
      },
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    await waitFor(() => {
      expect(mockSyncCrates).toHaveBeenCalledTimes(1);
    });

    expect(mockSyncCrates).toHaveBeenCalledWith(
      [
        cachedPage.releases[0]?.instance_id,
        cachedPage.releases[1]?.instance_id,
      ].map(String),
    );
    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Sync complete: Removed 2 releases from your crates.",
    );
  });

  it("does not retry automatic crate sync after a failed sync", async () => {
    const cachedPage = buildCachedCollection(2);
    await writePersistedCollectionCache("testuser", {
      pages: [cachedPage],
      pageParams: [COLLECTION_FULL_PAGE_PARAM],
      totalItems: cachedPage.pagination.items,
      fetchedAt: Date.now(),
    });

    mockFetchDiscogsCollection.mockResolvedValue(
      collectionFactory.build({}, { totalItems: cachedPage.pagination.items }),
    );
    mockSyncCrates.mockRejectedValue(new Error("HTTP error! status: 429"));

    renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });
      },
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    await waitFor(() => {
      expect(mockSyncCrates).toHaveBeenCalledTimes(1);
    });

    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(mockSyncCrates).toHaveBeenCalledTimes(1);
  });

  it("does not invalidate the collection query on first mount", async () => {
    const queryClient = createTestQueryClient();
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
    const page = buildSinglePageCollection(3);
    mockApiResponse(true, mockFetchDiscogsCollection, page, new Error("fail"));

    renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });
      },
      {
        queryClient,
        includeCollectionSync: false,
      },
    );

    await waitFor(() => {
      expect(mockFetchDiscogsCollection).toHaveBeenCalled();
    });

    expect(invalidateSpy).not.toHaveBeenCalled();
  });

  it("tracks discogsRateLimited once when collection fetch exhausts retries on 429", async () => {
    window.dataLayer = [];
    localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, "granted");
    mockFetchDiscogsCollection.mockRejectedValue(
      new ApiFetchError(429, "Rate limited", 0),
    );

    renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(
        window.dataLayer?.filter((item) => item.event === "discogsRateLimited"),
      ).toHaveLength(1);
    });

    expect(window.dataLayer?.[0]).toMatchObject({
      event: "discogsRateLimited",
      category: "discogs",
      label: "collection",
      value: "429",
    });
  });

  it("marks collection context when fetch exhausts retries on Discogs 502", async () => {
    mockFetchDiscogsCollection.mockRejectedValue(
      new ApiFetchError(502, DISCOGS_UPSTREAM_UNAVAILABLE_MESSAGE, 0),
    );

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useCollectionContext().state;
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(result.current.discogsUpstreamOutage).toBe(true);
    });
  });

  it("does not mark collection upstream outage for a 401 collection error", async () => {
    mockFetchDiscogsCollection.mockRejectedValueOnce(
      new ApiFetchError(401, "Not authenticated"),
    );
    mockCheckAuth.mockResolvedValueOnce(authStatusFactory.unauthenticated());

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useCollectionContext().state;
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });
    expect(result.current.discogsUpstreamOutage).toBe(false);
  });

  it("retries the collection fetch after a 401 when the first auth recheck is unauthenticated but the username cookie remains", async () => {
    const page = buildSinglePageCollection(3);
    setDocumentCookieForTests("discogs_username=testuser");
    mockFetchDiscogsCollection
      .mockRejectedValueOnce(new ApiFetchError(401, "Not authenticated"))
      .mockResolvedValueOnce(page);
    mockCheckAuth
      .mockResolvedValueOnce(authStatusFactory.unauthenticated())
      .mockResolvedValueOnce(authStatusFactory.authenticated());

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useAtomValue(allReleasesAtom);
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(result.current).toHaveLength(3);
    });

    expect(mockFetchDiscogsCollection).toHaveBeenCalledTimes(2);
    expect(mockCheckAuth).toHaveBeenCalledTimes(2);
  });

  it("rechecks auth and retries the collection fetch after a 401", async () => {
    const page = buildSinglePageCollection(3);
    mockFetchDiscogsCollection
      .mockRejectedValueOnce(new ApiFetchError(401, "Not authenticated"))
      .mockResolvedValueOnce(page);
    mockCheckAuth.mockResolvedValueOnce(authStatusFactory.authenticated());

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useAtomValue(allReleasesAtom);
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(result.current).toHaveLength(3);
    });

    expect(mockFetchDiscogsCollection).toHaveBeenCalledTimes(2);
    expect(mockFetchDiscogsCollection).toHaveBeenCalledWith({
      username: "testuser",
      page: 1,
      perPage: COLLECTION_FIRST_PAGE_SIZE,
    });
    expect(mockCheckAuth).toHaveBeenCalledTimes(1);
  });

  it("starts at full page size when a large collection size is stored", async () => {
    persistCollectionItemCount("testuser", 11_400);
    const page = collectionFactory.build(
      {},
      { page: 1, totalPages: 114, totalItems: 11_400, releaseCount: 4 },
    );
    page.pagination.per_page = COLLECTION_PAGE_SIZE;
    page.pagination.urls.next = "";
    mockFetchDiscogsCollection.mockResolvedValueOnce(page);

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useAtomValue(allReleasesAtom);
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(result.current).toHaveLength(4);
    });

    expect(mockFetchDiscogsCollection).toHaveBeenCalledTimes(1);
    expect(mockFetchDiscogsCollection).toHaveBeenCalledWith({
      username: "testuser",
      page: 1,
      perPage: COLLECTION_PAGE_SIZE,
    });
  });

  it("dispatches an error when a 401 session is gone", async () => {
    mockFetchDiscogsCollection.mockRejectedValueOnce(
      new ApiFetchError(401, "Not authenticated"),
    );
    mockCheckAuth.mockResolvedValueOnce(authStatusFactory.unauthenticated());

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useCollectionContext().state;
      },
      { includeCollectionSync: false },
    );

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    expect(mockFetchDiscogsCollection).toHaveBeenCalledTimes(1);
    expect(mockCheckAuth).toHaveBeenCalledTimes(1);
  });

  it("keeps hydrated releases visible when a background refetch fails", async () => {
    const cachedPage = buildCachedCollection(2);
    await writePersistedCollectionCache("testuser", {
      pages: [cachedPage],
      pageParams: [COLLECTION_FULL_PAGE_PARAM],
      totalItems: cachedPage.pagination.items,
      fetchedAt: Date.now(),
    });

    mockFetchDiscogsCollection.mockResolvedValueOnce(
      collectionFactory.build(
        {},
        {
          totalItems: cachedPage.pagination.items,
          totalPages: 1,
          releaseCount: cachedPage.releases.length,
        },
      ),
    );

    const queryClient = createTestQueryClient();

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return {
          releases: useAtomValue(allReleasesAtom),
          error: useCollectionContext().state.error,
        };
      },
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
        queryClient,
      },
    );

    await waitFor(() => {
      expect(result.current.releases).toHaveLength(2);
    });

    mockFetchDiscogsCollection.mockRejectedValue(
      new ApiFetchError(500, "Discogs collection fetch failed"),
    );

    await act(async () => {
      await queryClient.invalidateQueries({
        queryKey: DiscogsCollectionQueryKeys.byUsername("testuser"),
      });
    });

    await waitFor(() => {
      expect(mockFetchDiscogsCollection.mock.calls.length).toBeGreaterThan(1);
    });

    await waitFor(() => {
      expect(result.current.releases).toHaveLength(2);
      expect(result.current.error).toBeNull();
    });
  });

  it("loads the collection while auth is still revalidating in the background", async () => {
    const page = buildSinglePageCollection(3);
    mockApiResponse(true, mockFetchDiscogsCollection, page, new Error("fail"));

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useAtomValue(allReleasesAtom);
      },
      {
        authInitialState: {
          ...testAuthenticatedAuthState,
          isCheckingAuth: true,
        },
        includeCollectionSync: false,
      },
    );

    await waitFor(() => {
      expect(result.current).toHaveLength(3);
    });

    expect(mockFetchDiscogsCollection).toHaveBeenCalled();
  });

  it("serves a validated cache hit without refetching the full collection", async () => {
    const cachedPage = buildCachedCollection(2);
    cachedPage.pagination.urls.next = "";
    await writePersistedCollectionCache("testuser", {
      pages: [cachedPage],
      pageParams: [COLLECTION_FULL_PAGE_PARAM],
      totalItems: cachedPage.pagination.items,
      fetchedAt: Date.now(),
    });

    mockFetchDiscogsCollection.mockResolvedValue(
      collectionFactory.build(
        {},
        {
          totalItems: cachedPage.pagination.items,
          totalPages: 1,
          releaseCount: cachedPage.releases.length,
        },
      ),
    );

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return {
          releases: useAtomValue(allReleasesAtom),
          loadState: useCollectionLoadState(),
        };
      },
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    await waitFor(() => {
      expect(result.current.releases).toHaveLength(2);
      expect(result.current.loadState.isLoading).toBe(false);
    });

    expect(mockFetchDiscogsCollection).toHaveBeenCalledTimes(1);
    expect(mockFetchDiscogsCollection).toHaveBeenCalledWith({
      username: "testuser",
      page: 1,
      perPage: COLLECTION_PAGE_SIZE,
    });
  });

  it("reports loading from useCollectionLoadState until cache prep finishes", async () => {
    const cachedPage = buildCachedCollection(2);
    await writePersistedCollectionCache("testuser", {
      pages: [cachedPage],
      pageParams: [COLLECTION_FULL_PAGE_PARAM],
      totalItems: cachedPage.pagination.items,
      fetchedAt: Date.now(),
    });

    let resolveValidation: (value: unknown) => void = () => {};
    const pendingValidation = new Promise((resolve) => {
      resolveValidation = resolve;
    });
    mockFetchDiscogsCollection.mockReturnValueOnce(
      pendingValidation as Promise<ReturnType<typeof collectionFactory.build>>,
    );

    const { result } = renderFeatureHook(() => useCollectionLoadState(), {
      authInitialState: testAuthenticatedAuthState,
      includeCollectionSync: false,
    });

    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      resolveValidation(
        collectionFactory.build(
          {},
          {
            totalItems: cachedPage.pagination.items,
            totalPages: 1,
            releaseCount: cachedPage.releases.length,
          },
        ),
      );
      await pendingValidation;
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
  });

  it("loads the grid after refresh when playback was persisted and cache is valid", async () => {
    const cachedPage = buildCachedCollection(2);
    await writePersistedCollectionCache("testuser", {
      pages: [cachedPage],
      pageParams: [COLLECTION_FULL_PAGE_PARAM],
      totalItems: cachedPage.pagination.items,
      fetchedAt: Date.now(),
    });
    localStorage.setItem(
      "filtermydiscogs_release_playback",
      JSON.stringify({
        instanceId: String(cachedPage.releases[0]?.instance_id),
        trackPosition: "A1",
      }),
    );

    mockFetchDiscogsCollection.mockResolvedValue(
      collectionFactory.build(
        {},
        {
          totalItems: cachedPage.pagination.items,
          totalPages: 1,
          releaseCount: cachedPage.releases.length,
        },
      ),
    );

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return {
          releases: useAtomValue(allReleasesAtom),
          loadState: useCollectionLoadState(),
        };
      },
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    await waitFor(() => {
      expect(result.current.releases).toHaveLength(2);
      expect(result.current.loadState.isLoading).toBe(false);
    });
  });

  it("reports not loading from useCollectionLoadState when query pages exist", async () => {
    const page = buildSinglePageCollection(3);
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(
      DiscogsCollectionQueryKeys.byUsername("testuser"),
      {
        pages: [page],
        pageParams: [COLLECTION_FULL_PAGE_PARAM],
      },
    );

    const { result } = renderFeatureHook(() => useCollectionLoadState(), {
      queryClient,
      authInitialState: testAuthenticatedAuthState,
      includeCollectionSync: false,
    });

    expect(result.current.isLoading).toBe(false);
  });

  it("retries after a 503 without rechecking auth", async () => {
    const page = buildSinglePageCollection(3);
    mockFetchDiscogsCollection
      .mockRejectedValueOnce(
        new ApiFetchError(
          503,
          "Discogs rate limit exceeded. Please try again shortly.",
          10,
        ),
      )
      .mockResolvedValueOnce(page);

    const { result } = renderFeatureHook(
      () => {
        useCollectionData({
          username: "testuser",
          isAuthenticated: true,
        });

        return useAtomValue(allReleasesAtom);
      },
      { includeCollectionSync: false },
    );

    await waitFor(
      () => {
        expect(result.current).toHaveLength(3);
      },
      { timeout: 3000 },
    );

    expect(mockFetchDiscogsCollection).toHaveBeenCalledTimes(2);
    expect(mockCheckAuth).not.toHaveBeenCalled();
  });
});
