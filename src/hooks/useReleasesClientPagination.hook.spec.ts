import { beforeEach, describe, expect, it } from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import { SortValues } from "src/constants/sortValues";
import { FiltersActionTypes } from "src/context/filters.context";
import { useReleasesClient } from "src/hooks/useReleasesClient.hook";
import {
  applyUrl,
  buildSinglePageCollection,
  COLLECTION_GRID_PAGE_SIZE_TEST,
  mockFetchDiscogsCollection,
  mockUpdateUserPreferences,
  mockUsePathname,
  mockUseRouter,
  mockUseSearchParams,
  setupReleasesClientPaginationBeforeEach,
  useReleasesClientHarness,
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

describe("useReleasesClient grid pagination", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    restoreUseCollectionLoadStateMock();
    mockUpdateUserPreferences.mockResolvedValue(
      userPreferencesFactory.defaultsApiResponse(),
    );
    setupReleasesClientPaginationBeforeEach();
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

  it("advances to the next grid page when requested", async () => {
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(120)),
      new Error("fail"),
    );

    const scrollElement = document.createElement("div");
    const { result, rerender } = renderFeatureHook(
      () => useReleasesClientHarness(scrollElement),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(120);
    });

    expect(result.current.visibleReleases).toHaveLength(
      COLLECTION_GRID_PAGE_SIZE_TEST,
    );
    expect(result.current.pageIndex).toBe(0);

    act(() => {
      result.current.goToNextPage();
    });
    rerender();

    await waitFor(() => {
      expect(result.current.pageIndex).toBe(1);
    });
    expect(result.current.visibleReleases).toHaveLength(
      COLLECTION_GRID_PAGE_SIZE_TEST,
    );
    expect(result.current.isOnLaterGridPage).toBe(true);
    expect(mockUseSearchParams().get("page")).toBe("2");
  });

  it("keeps the URL grid page while more collection pages are still loading", async () => {
    applyUrl("/collection?page=2");
    mockUseCollectionLoadState.mockReturnValue({
      isLoading: true,
      isError: false,
      hasNextPage: true,
      isFetchingNextPage: true,
      queryError: null,
    });

    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(50)),
      new Error("fail"),
    );

    const scrollElement = document.createElement("div");
    const { result } = renderFeatureHook(
      () => useReleasesClientHarness(scrollElement),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(50);
    });
    expect(result.current.pageIndex).toBe(1);
    expect(mockUseSearchParams().get("page")).toBe("2");
  });

  it("opens the grid page from the URL on first paint", async () => {
    applyUrl("/collection?page=2");

    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(120)),
      new Error("fail"),
    );

    const scrollElement = document.createElement("div");
    const { result } = renderFeatureHook(
      () => useReleasesClientHarness(scrollElement),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(120);
      expect(result.current.pageIndex).toBe(1);
    });
    expect(result.current.isOnLaterGridPage).toBe(true);
  });

  it("resets to the first page when filters change", async () => {
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(120)),
      new Error("fail"),
    );

    const scrollElement = document.createElement("div");
    const { result, rerender } = renderFeatureHook(
      () => useReleasesClientHarness(scrollElement),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(120);
    });

    act(() => {
      result.current.goToPageIndex(2);
    });
    rerender();

    await waitFor(() => {
      expect(result.current.pageIndex).toBe(2);
    });

    act(() => {
      result.current.filtersDispatch({
        type: FiltersActionTypes.SetSort,
        payload: SortValues.AZArtist,
      });
    });

    rerender();

    await waitFor(() => {
      expect(result.current.pageIndex).toBe(0);
    });
    expect(result.current.visibleReleases).toHaveLength(
      COLLECTION_GRID_PAGE_SIZE_TEST,
    );
  });

  it("exposes visibleCountResetKey and updates it when sort changes", async () => {
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(120)),
      new Error("fail"),
    );

    const scrollElement = document.createElement("div");
    const { result, rerender } = renderFeatureHook(
      () => useReleasesClientHarness(scrollElement),
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(120);
    });

    const resetKeyBefore = result.current.visibleCountResetKey;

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
