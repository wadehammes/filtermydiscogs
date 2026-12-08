import { beforeEach, describe, expect, it } from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import { SortValues } from "src/constants/sortValues";
import { FiltersActionTypes } from "src/context/filters.context";
import { useReleasesClient } from "src/hooks/useReleasesClient.hook";
import {
  applyUrl,
  buildSinglePageCollection,
  INITIAL_VISIBLE_RELEASES,
  intersectionObserver,
  mockFetchDiscogsCollection,
  mockUpdateUserPreferences,
  mockUsePathname,
  mockUseRouter,
  setupReleasesClientInfiniteScrollBeforeEach,
  triggerSentinelIntersection,
  useReleasesClientHarness,
  VISIBLE_BATCH_SIZE,
} from "src/hooks/useReleasesClient.hook.spec.helpers";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { userPreferencesFactory } from "src/tests/factories/UserPreferences.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { createMockAppRouter } from "src/tests/mocks/mockAppRouter.mock";
import { setupMockMatchMedia } from "src/tests/mocks/mockMatchMedia.mock";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { act, renderFeatureHook, waitFor } from "test-utils";

const mockUseCollectionLoadState = jest.fn<
  ReturnType<
    typeof import("src/hooks/useCollectionData.hook").useCollectionLoadState
  >,
  []
>();

jest.mock("src/hooks/useCollectionData.hook", () => {
  const actual = jest.requireActual<
    typeof import("src/hooks/useCollectionData.hook")
  >("src/hooks/useCollectionData.hook");

  return {
    ...actual,
    useCollectionLoadState: () => mockUseCollectionLoadState(),
  };
});

jest.mock("src/api/urls", () => ({
  api: {
    discogsCollection: jest.fn(),
    updateUserPreferences: jest.fn(),
  },
}));

const restoreUseCollectionLoadStateMock = () => {
  const actual = jest.requireActual<
    typeof import("src/hooks/useCollectionData.hook")
  >("src/hooks/useCollectionData.hook");
  mockUseCollectionLoadState.mockImplementation(() =>
    actual.useCollectionLoadState(),
  );
};

describe("useReleasesClient infinite scroll", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    restoreUseCollectionLoadStateMock();
    mockUpdateUserPreferences.mockResolvedValue(
      userPreferencesFactory.defaultsApiResponse(),
    );
    setupReleasesClientInfiniteScrollBeforeEach();
    setupMockMatchMedia({ desktop: true });
    mockUsePathname.mockReturnValue("/collection");
    applyUrl("/collection");
    mockUseRouter.mockReturnValue(
      createMockAppRouter({
        push: jest.fn((url: string) => {
          applyUrl(url);
        }),
        replace: jest.fn((url: string) => {
          applyUrl(url);
        }),
      }),
    );
  });

  it("observes the provided scroll container instead of playback context", async () => {
    const scrollElement = document.createElement("div");
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(1)),
      new Error("fail"),
    );

    const { result } = renderFeatureHook(
      () => useReleasesClient({ scrollElement }),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    act(() => {
      result.current.infiniteScrollRef(document.createElement("div"));
    });

    await waitFor(() => {
      expect(intersectionObserver.getLastObserverRoot()).toBe(scrollElement);
    });
  });

  it("does not observe the viewport when ReleasesClient passes the scroll container", async () => {
    const scrollElement = document.createElement("div");
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(120)),
      new Error("fail"),
    );

    const { result } = renderFeatureHook(
      () => useReleasesClient({ scrollElement }),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    act(() => {
      result.current.infiniteScrollRef(document.createElement("div"));
    });

    await waitFor(() => {
      expect(intersectionObserver.getLastObserverRoot()).toBe(scrollElement);
    });
    expect(intersectionObserver.getLastObserverRoot()).not.toBeNull();
  });

  it("expands the visible release window when the sentinel enters view", async () => {
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(250)),
      new Error("fail"),
    );

    const { result, rerender } = renderFeatureHook(
      () => useReleasesClientHarness(document.createElement("div")),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(250);
    });
    expect(result.current.visibleReleases).toHaveLength(
      INITIAL_VISIBLE_RELEASES,
    );

    triggerSentinelIntersection(result.current.infiniteScrollRef);
    rerender();

    await waitFor(() => {
      expect(result.current.visibleReleases).toHaveLength(
        INITIAL_VISIBLE_RELEASES + VISIBLE_BATCH_SIZE,
      );
    });
  });

  it("keeps the expanded visible window when the collection grows", async () => {
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(250)),
      new Error("fail"),
    );

    const { result, rerender } = renderFeatureHook(
      () => useReleasesClientHarness(document.createElement("div")),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(250);
    });

    triggerSentinelIntersection(result.current.infiniteScrollRef);
    rerender();

    await waitFor(() => {
      expect(result.current.visibleReleases).toHaveLength(
        INITIAL_VISIBLE_RELEASES + VISIBLE_BATCH_SIZE,
      );
    });

    act(() => {
      result.current.filtersDispatch({
        type: FiltersActionTypes.SetAllReleases,
        payload: releaseFactory.buildList(300),
      });
    });

    rerender();

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(300);
    });
    expect(result.current.visibleReleases).toHaveLength(
      INITIAL_VISIBLE_RELEASES + VISIBLE_BATCH_SIZE,
    );
  });

  it("resets the visible window when filters change", async () => {
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(250)),
      new Error("fail"),
    );

    const { result, rerender } = renderFeatureHook(
      () => useReleasesClientHarness(document.createElement("div")),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(250);
    });

    triggerSentinelIntersection(result.current.infiniteScrollRef);
    rerender();

    await waitFor(() => {
      expect(result.current.visibleReleases).toHaveLength(
        INITIAL_VISIBLE_RELEASES + VISIBLE_BATCH_SIZE,
      );
    });

    act(() => {
      result.current.filtersDispatch({
        type: FiltersActionTypes.SetSort,
        payload: SortValues.AZArtist,
      });
    });

    rerender();

    await waitFor(() => {
      expect(result.current.visibleReleases).toHaveLength(
        INITIAL_VISIBLE_RELEASES,
      );
    });
  });

  it("exposes visibleCountResetKey and updates it when sort changes", async () => {
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(120)),
      new Error("fail"),
    );

    const { result, rerender } = renderFeatureHook(
      () => useReleasesClientHarness(document.createElement("div")),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(120);
    });

    const resetKeyBefore = result.current.visibleCountResetKey;
    expect(typeof resetKeyBefore).toBe("string");
    expect(resetKeyBefore.length).toBeGreaterThan(0);

    act(() => {
      result.current.filtersDispatch({
        type: FiltersActionTypes.SetSort,
        payload: SortValues.AZArtist,
      });
    });

    rerender();

    await waitFor(() => {
      expect(result.current.visibleCountResetKey).not.toBe(resetKeyBefore);
    });
  });

  it("resets the visible window when then-by sort changes", async () => {
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(250)),
      new Error("fail"),
    );

    const { result, rerender } = renderFeatureHook(
      () => useReleasesClientHarness(document.createElement("div")),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(250);
    });

    triggerSentinelIntersection(result.current.infiniteScrollRef);
    rerender();

    await waitFor(() => {
      expect(result.current.visibleReleases).toHaveLength(
        INITIAL_VISIBLE_RELEASES + VISIBLE_BATCH_SIZE,
      );
    });

    act(() => {
      result.current.filtersDispatch({
        type: FiltersActionTypes.SetSortSecondary,
        payload: SortValues.AZTitle,
      });
    });

    rerender();

    await waitFor(() => {
      expect(result.current.visibleReleases).toHaveLength(
        INITIAL_VISIBLE_RELEASES,
      );
    });
  });

  it("exposes queryError from collection load state", () => {
    const queryError = new ApiFetchError(502, "Discogs unavailable");
    mockUseCollectionLoadState.mockReturnValue({
      isLoading: false,
      isError: true,
      hasNextPage: false,
      isFetchingNextPage: false,
      queryError,
    });

    const { result } = renderFeatureHook(() => useReleasesClient(), {
      authInitialState: testAuthenticatedAuthState,
    });

    expect(result.current.queryError).toBe(queryError);
  });
});
