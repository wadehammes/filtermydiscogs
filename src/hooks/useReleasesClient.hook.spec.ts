import { beforeEach, describe, expect, it } from "@jest/globals";
import { VIEW_STATE_STORAGE_KEY } from "src/constants/storageKeys";
import { useReleasesClient } from "src/hooks/useReleasesClient.hook";
import {
  applyUrl,
  buildSinglePageCollection,
  INITIAL_VISIBLE_RELEASES,
  mockFetchDiscogsCollection,
  mockUpdateUserPreferences,
  mockUsePathname,
  mockUseRouter,
  setupReleasesClientInfiniteScrollBeforeEach,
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

describe("useReleasesClient", () => {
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

  it("switches from list to card view on mobile", async () => {
    localStorage.setItem(
      VIEW_STATE_STORAGE_KEY,
      JSON.stringify({ currentView: "list", previousView: "card" }),
    );
    setupMockMatchMedia({ desktop: false });

    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releaseFactory.buildList(1)),
      new Error("fail"),
    );

    const { result } = renderFeatureHook(() => useReleasesClient(), {
      authInitialState: testAuthenticatedAuthState,
    });

    await waitFor(() => {
      expect(result.current.currentView).toBe("card");
    });
  });

  it("caps visible releases until the scroll sentinel expands the window", async () => {
    const releases = releaseFactory.buildList(150);
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releases),
      new Error("fail"),
    );

    const { result } = renderFeatureHook(() => useReleasesClient(), {
      authInitialState: testAuthenticatedAuthState,
    });

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(150);
    });

    expect(result.current.visibleReleases).toHaveLength(
      INITIAL_VISIBLE_RELEASES,
    );
  });

  it("exits random mode when switching to card view", async () => {
    const releases = releaseFactory.buildList(3);
    mockApiResponse(
      true,
      mockFetchDiscogsCollection,
      buildSinglePageCollection(releases),
      new Error("fail"),
    );

    const { result } = renderFeatureHook(() => useReleasesClient(), {
      authInitialState: testAuthenticatedAuthState,
    });

    await waitFor(() => {
      expect(result.current.releaseCount).toBe(3);
    });

    act(() => {
      result.current.handleViewChange("random");
    });

    await waitFor(() => {
      expect(result.current.isRandomMode).toBe(true);
    });

    act(() => {
      result.current.handleViewChange("card");
    });

    await waitFor(() => {
      expect(result.current.isRandomMode).toBe(false);
      expect(result.current.currentView).toBe("card");
    });
  });
});
