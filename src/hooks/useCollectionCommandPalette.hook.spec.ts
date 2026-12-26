import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { api } from "src/api/urls";
import { collectionCommandPaletteOpenAtom } from "src/atoms/collectionCommandPaletteUi.atoms";
import { SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY } from "src/constants/supportProjectToast.constants";
import {
  AuthQueryKeys,
  UserPreferencesQueryKeys,
} from "src/hooks/queries/querykeys.constants";
import type { AuthStatus } from "src/services/auth.service";
import { collectionCommandExamplePromptReleasesFactory } from "src/tests/factories/CollectionCommandExamplePromptReleases.factory";
import { collectionCommandIntentFactory } from "src/tests/factories/CollectionCommandIntent.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { userPreferencesFactory } from "src/tests/factories/UserPreferences.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { setupMockMatchMedia } from "src/tests/mocks/mockMatchMedia.mock";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import type { DiscogsRelease } from "src/types";
import type { FacetOptions } from "src/types/filters.types";
import { sanitizeCollectionCommandIntent } from "src/utils/collectionCommandIntent";
import { recordCollectionCommandPromptHistory } from "src/utils/collectionCommandPromptHistory";
import { computeFacetOptions } from "src/utils/computeFacetOptions";
import { inactiveFilterSelectionDefaults } from "src/utils/filtersStorage";
import { act, fireEvent, renderFeatureHook, waitFor } from "test-utils";

jest.mock("src/api/urls");

const mockSaveViewFromFilters = jest.fn(() => true);

jest.mock("src/hooks/useFilterViews.hook", () => ({
  useFilterViews: () => ({
    saveViewFromFilters: mockSaveViewFromFilters,
    canAddView: true,
  }),
}));

jest.mock("src/utils/toast", () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

const mockFiltersDispatch = jest.fn();

let mockAllReleases: DiscogsRelease[] = [];
let mockFacetOptions: FacetOptions = {
  availableStyles: ["Techno"],
  availableYears: [2018],
  availableFormats: ["Vinyl"],
};

jest.mock("src/utils/collectionCommandSetListCatalogSource", () => ({
  resolveCollectionCommandSetListCatalogSource: ({
    inMemoryReleases,
    winnowedFacetOptions,
  }: {
    inMemoryReleases: DiscogsRelease[];
    winnowedFacetOptions: FacetOptions;
  }) =>
    Promise.resolve({
      releases: inMemoryReleases,
      commandPaletteFacetOptions: winnowedFacetOptions,
    }),
}));

jest.mock("src/hooks/useFilterAtoms.hook", () => ({
  useAllReleases: () => mockAllReleases,
  useFacetOptions: () => mockFacetOptions,
  useFiltersDispatch: () => mockFiltersDispatch,
}));

const mockApi = jest.mocked(api);

import { useCollectionCommandPalette } from "src/hooks/useCollectionCommandPalette.hook";

const renderPaletteHook = (queryClient?: QueryClient) =>
  renderFeatureHook(() => useCollectionCommandPalette(), {
    authInitialState: testAuthenticatedAuthState,
    includeCollectionSync: false,
    ...(queryClient !== undefined ? { queryClient } : {}),
  });

describe("useCollectionCommandPalette", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(mockApi, {
      interpretCollectionCommand: jest.fn(),
      userPreferences: jest.fn(),
      addReleaseToCrate: jest.fn(),
    });
    mockAllReleases = releaseFactory.buildList(3);
    mockFacetOptions = {
      availableStyles: ["Techno"],
      availableYears: [2018],
      availableFormats: ["Vinyl"],
    };
    mockApiResponse(
      true,
      mockApi.userPreferences,
      userPreferencesFactory.defaultsApiResponse(),
      new Error("preferences failed"),
    );
    mockSaveViewFromFilters.mockReturnValue(true);
    setupMockMatchMedia();
  });

  it("when palette opens or closes, syncs collectionCommandPaletteOpenAtom", () => {
    const { result } = renderFeatureHook(
      () => {
        const palette = useCollectionCommandPalette();
        const collectionCommandPaletteOpen = useAtomValue(
          collectionCommandPaletteOpenAtom,
        );

        return { ...palette, collectionCommandPaletteOpen };
      },
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    expect(result.current.collectionCommandPaletteOpen).toBe(false);

    act(() => {
      result.current.openPalette();
    });

    expect(result.current.collectionCommandPaletteOpen).toBe(true);

    act(() => {
      result.current.closePalette();
    });

    expect(result.current.collectionCommandPaletteOpen).toBe(false);
  });

  it("when interpret succeeds then query changes, clears preview", async () => {
    const intent = collectionCommandIntentFactory.withStyles(["Techno"], {
      selectedYears: [2018],
    });
    mockApiResponse(
      true,
      mockApi.interpretCollectionCommand,
      { mode: "filter", intent },
      new Error("interpret failed"),
    );

    const { result } = renderPaletteHook();

    act(() => {
      result.current.setQuery("techno from 2018");
    });

    act(() => {
      result.current.runInterpret();
    });

    await waitFor(() => {
      expect(result.current.previewFilters).not.toBeNull();
      expect(result.current.previewSourcePrompt).toBe("techno from 2018");
    });

    act(() => {
      result.current.setQuery("techno from 2019");
    });

    await waitFor(() => {
      expect(result.current.previewFilters).toBeNull();
      expect(result.current.previewSourcePrompt).toBeNull();
    });
  });

  it("when startOver is called, clears query and preview without closing", async () => {
    const intent = collectionCommandIntentFactory.withStyles(["Techno"], {
      selectedYears: [2018],
    });
    mockApiResponse(
      true,
      mockApi.interpretCollectionCommand,
      { mode: "filter", intent },
      new Error("interpret failed"),
    );

    const { result } = renderPaletteHook();

    act(() => {
      result.current.openPalette();
    });

    act(() => {
      result.current.setQuery("techno from 2018");
    });

    act(() => {
      result.current.runInterpret();
    });

    await waitFor(() => {
      expect(result.current.previewFilters).not.toBeNull();
    });

    act(() => {
      result.current.startOver();
    });

    await waitFor(() => {
      expect(result.current.query).toBe("");
      expect(result.current.previewFilters).toBeNull();
      expect(result.current.open).toBe(true);
    });
  });

  it("when runInterpretForPrompt is called, sets query and calls interpret API", async () => {
    const intent = collectionCommandIntentFactory.withStyles([
      "House",
      "Disco",
    ]);
    mockApiResponse(
      true,
      mockApi.interpretCollectionCommand,
      { mode: "filter", intent },
      new Error("interpret failed"),
    );

    const { result } = renderPaletteHook();

    act(() => {
      result.current.runInterpretForPrompt(
        "  Show me House AND Disco releases from the 2010s  ",
      );
    });

    await waitFor(() => {
      expect(mockApi.interpretCollectionCommand).toHaveBeenCalledWith(
        expect.objectContaining({
          prompt: "Show me House AND Disco releases from the 2010s",
        }),
      );
      expect(result.current.query).toBe(
        "Show me House AND Disco releases from the 2010s",
      );
    });
  });

  it("when collection releases include exclude tags, sanitize keeps excludedStyles for palette preview", () => {
    const releases = [
      releaseFactory.withStyles(["Deep House", "House"], {
        basic_information: { year: 2018 },
      }),
    ];
    const intent = collectionCommandIntentFactory.build({
      selectedStyles: ["Deep House"],
      excludedStyles: ["House"],
    });
    const facets = computeFacetOptions({
      releases,
      ...inactiveFilterSelectionDefaults,
    });
    const { filters } = sanitizeCollectionCommandIntent(intent, facets);

    expect(filters.excludedStyles).toEqual(["House"]);
    expect(filters.selectedStyles).toEqual(["Deep House"]);
  });

  it("when runInterpret is a filter heuristic prompt, calls interpret without a set-list catalog", async () => {
    const intent = collectionCommandIntentFactory.withStyles(["Techno"]);
    mockApiResponse(
      true,
      mockApi.interpretCollectionCommand,
      { mode: "filter", intent },
      new Error("interpret failed"),
    );

    const { result } = renderPaletteHook();

    act(() => {
      result.current.setQuery("Show me techno from 2018");
    });

    act(() => {
      result.current.runInterpret();
    });

    await waitFor(() => {
      expect(mockApi.interpretCollectionCommand).toHaveBeenCalledWith({
        prompt: "Show me techno from 2018",
      });
      const [callBody] =
        jest.mocked(mockApi.interpretCollectionCommand).mock.calls.at(-1) ?? [];
      expect(callBody).not.toHaveProperty("candidates");
    });
  });

  it("when runInterpret succeeds, calls the interpret API with a trimmed prompt", async () => {
    const intent = collectionCommandIntentFactory.withStyles(["Techno"]);
    mockApiResponse(
      true,
      mockApi.interpretCollectionCommand,
      { mode: "filter", intent },
      new Error("interpret failed"),
    );

    const { result } = renderPaletteHook();

    act(() => {
      result.current.setQuery("  techno  ");
    });

    act(() => {
      result.current.runInterpret();
    });

    await waitFor(() => {
      expect(mockApi.interpretCollectionCommand).toHaveBeenCalledWith(
        expect.objectContaining({ prompt: "techno" }),
      );
      expect(result.current.previewFilters).not.toBeNull();
      expect(result.current.canSaveFromPreview).toBe(true);
    });
  });

  it("when set-list interpret succeeds, stores ordered set preview", async () => {
    const releaseIds = [1, 2, 3, 4, 5, 6, 7, 8] as const;
    mockAllReleases =
      collectionCommandExamplePromptReleasesFactory.forSetListReleaseIds(
        releaseIds,
      );
    const setList = collectionCommandSetListRecommendationFactory.forReleaseIds(
      [...releaseIds],
    );
    mockApiResponse(
      true,
      mockApi.interpretCollectionCommand,
      { mode: "setList", setList },
      new Error("interpret failed"),
    );

    const { result } = renderPaletteHook();

    act(() => {
      result.current.setQuery("90 min DJ set for a basement bar");
    });

    act(() => {
      result.current.runInterpret();
    });

    await waitFor(() => {
      expect(result.current.previewSetList).toEqual(setList);
      expect(result.current.previewSetListDisplay?.pickCount).toBe(8);
      expect(result.current.previewFilters).toBeNull();
    });
  });

  it("when interpret returns support toast flags, stores collection Ask toast context", async () => {
    const intent = collectionCommandIntentFactory.withStyles(["Techno"]);
    mockApiResponse(
      true,
      mockApi.interpretCollectionCommand,
      {
        mode: "filter",
        intent,
        showSupportProjectToast: true,
        supportProjectToastContext: "collectionAsk",
      },
      new Error("interpret failed"),
    );

    const queryClient = new QueryClient();
    const authStatus: AuthStatus = {
      isAuthenticated: true,
      username: "testuser",
      userId: "123",
      avatarUrl: null,
      reconnectUsername: null,
      rateLimited: false,
      discogsUnavailable: false,
      showSupportProjectToast: false,
    };
    queryClient.setQueryData(AuthQueryKeys.all(), authStatus);

    const { result } = renderPaletteHook(queryClient);

    act(() => {
      result.current.setQuery("techno records");
    });

    act(() => {
      result.current.runInterpret();
    });

    await waitFor(() => {
      expect(result.current.previewFilters).not.toBeNull();
    });

    expect(
      sessionStorage.getItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY),
    ).toBe("collectionAsk");
    expect(queryClient.getQueryData<AuthStatus>(AuthQueryKeys.all())).toEqual({
      ...authStatus,
      showSupportProjectToast: true,
    });
  });

  it("when interpret fails, clears preview state and surfaces a mutation error", async () => {
    mockApi.interpretCollectionCommand.mockRejectedValue(
      new Error("interpret failed"),
    );

    const { result } = renderPaletteHook();

    act(() => {
      result.current.setQuery("broken command");
    });

    act(() => {
      result.current.runInterpret();
    });

    await waitFor(() => {
      expect(result.current.interpretMutation.isError).toBe(true);
    });

    expect(result.current.previewFilters).toBeNull();
    expect(result.current.previewSetList).toBeNull();
  });

  it("when runInterpret is called with only whitespace, does not call the interpret API", () => {
    const { result } = renderPaletteHook();

    act(() => {
      result.current.setQuery("   ");
      result.current.runInterpret();
    });

    expect(mockApi.interpretCollectionCommand).not.toHaveBeenCalled();
  });

  it("when the collection command shortcut is pressed outside typing targets, toggles the palette open and closed", () => {
    const { result } = renderPaletteHook();

    expect(result.current.open).toBe(false);

    act(() => {
      fireEvent.keyDown(document.body, {
        key: "k",
        code: "KeyK",
        metaKey: true,
        shiftKey: true,
      });
    });

    expect(result.current.open).toBe(true);

    act(() => {
      fireEvent.keyDown(document.body, {
        key: "k",
        code: "KeyK",
        metaKey: true,
        shiftKey: true,
      });
    });

    expect(result.current.open).toBe(false);
  });

  it("when collection command palette is disabled in preferences, openPalette does not open the dialog", () => {
    const queryClient = new QueryClient();
    const userId = testAuthenticatedAuthState.userId ?? "123";
    queryClient.setQueryData(UserPreferencesQueryKeys.byUserId(userId), {
      ...userPreferencesFactory.defaults(),
      collectionCommandPaletteEnabled: false,
    });

    const { result } = renderPaletteHook(queryClient);

    expect(result.current.paletteEnabled).toBe(false);

    act(() => {
      result.current.openPalette();
    });

    expect(result.current.open).toBe(false);
  });

  it("when clearPromptHistory is called, clears stored recent prompts while the palette is open", () => {
    recordCollectionCommandPromptHistory({
      userId: testAuthenticatedAuthState.userId ?? "123",
      prompt: "techno from 2018",
    });

    const { result } = renderPaletteHook();

    act(() => {
      result.current.openPalette();
    });

    expect(result.current.promptHistory).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ prompt: "techno from 2018" }),
      ]),
    );

    act(() => {
      result.current.clearPromptHistory();
    });

    expect(result.current.promptHistory).toEqual([]);
  });
});
