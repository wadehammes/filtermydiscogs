import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { api } from "src/api/urls";
import { sessionFiltersAtom } from "src/atoms/filters.atoms";
import { SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY } from "src/constants/supportProjectToast.constants";
import { AuthQueryKeys } from "src/hooks/queries/querykeys.constants";
import { useFilterViews } from "src/hooks/useFilterViews.hook";
import type { AuthStatus } from "src/services/auth.service";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  persistedFiltersFactory,
  userPreferencesFactory,
} from "src/tests/factories/UserPreferences.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { SeedCollectionFilters } from "src/tests/utils/seedCollectionFilters";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { createFilterView } from "src/utils/filterViews";
import * as toastModule from "src/utils/toast";
import { resetUserPreferencesPersistQueue } from "src/utils/userPreferencesPersistQueue";
import { act, renderFeatureHook, waitFor } from "test-utils";

jest.mock("src/api/urls");

jest.mock("src/analytics/productAnalyticsEvents", () => ({
  trackFilterViewSaved: jest.fn(),
}));

const mockApi = jest.mocked(api);

const technoFilters = persistedFiltersFactory.withDefaults({
  selectedStyles: ["Techno"],
});

const defaultReleases = [
  releaseFactory.withStyles(["Techno"], {
    basic_information: { year: 2018 },
  }),
];

const renderFilterViewsHook = (
  sessionFilters: typeof technoFilters = technoFilters,
  preferences = userPreferencesFactory.asApiResponse({ filterViews: [] }),
  queryClient?: QueryClient,
) => {
  mockApiResponse(
    true,
    mockApi.userPreferences,
    preferences,
    new Error("preferences failed"),
  );

  return renderFeatureHook(
    () => {
      const views = useFilterViews();
      const sessionFiltersValue = useAtomValue(sessionFiltersAtom);

      return { views, sessionFiltersValue };
    },
    {
      wrapper: ({ children }) => (
        <SeedCollectionFilters
          releases={defaultReleases}
          sessionFilters={sessionFilters}
        >
          {children}
        </SeedCollectionFilters>
      ),
      authInitialState: testAuthenticatedAuthState,
      includeCollectionSync: false,
      ...(queryClient !== undefined ? { queryClient } : {}),
    },
  );
};

describe("useFilterViews", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    resetUserPreferencesPersistQueue();
    jest
      .spyOn(toastModule.toast, "success")
      .mockImplementation(() => "toast-id");
    jest.spyOn(toastModule.toast, "error").mockImplementation(() => "toast-id");
    Object.assign(mockApi, {
      userPreferences: jest.fn(),
      updateUserPreferences: jest.fn(),
    });
    mockApiResponse(
      true,
      mockApi.updateUserPreferences,
      userPreferencesFactory.defaultsApiResponse(),
      new Error("preferences update failed"),
    );
  });

  it("when filters are saveable and unmatched, exposes canSaveCurrentView", async () => {
    const { result } = renderFilterViewsHook();

    await waitFor(() => {
      expect(result.current.views.canSaveCurrentView).toBe(true);
    });
    expect(result.current.views.hasActiveFilters).toBe(true);
    expect(result.current.views.matchingView).toBeNull();
  });

  it("when saveCurrentView succeeds, persists the view and shows success toast", async () => {
    const { result } = renderFilterViewsHook();

    await waitFor(() => {
      expect(result.current.views.canSaveCurrentView).toBe(true);
    });

    act(() => {
      expect(result.current.views.saveCurrentView("Techno shelf")).toBe(true);
    });

    await waitFor(() => {
      expect(mockApi.updateUserPreferences).toHaveBeenCalledWith(
        expect.objectContaining({
          filterViews: [expect.objectContaining({ name: "Techno shelf" })],
        }),
      );
    });
    expect(toastModule.toast.success).toHaveBeenCalledWith("View saved");
  });

  it("when saveCurrentView returns support toast fields, updates auth cache and session", async () => {
    const queryClient = new QueryClient();
    const authStatus: AuthStatus = {
      isAuthenticated: true,
      username: "digger",
      userId: "42",
      avatarUrl: null,
      reconnectUsername: null,
      rateLimited: false,
      discogsUnavailable: false,
      showSupportProjectToast: false,
    };
    queryClient.setQueryData(AuthQueryKeys.all(), authStatus);
    mockApiResponse(
      true,
      mockApi.updateUserPreferences,
      {
        ...userPreferencesFactory.defaultsApiResponse(),
        showSupportProjectToast: true,
        supportProjectToastContext: "firstSavedView",
      },
      new Error("preferences update failed"),
    );

    const { result } = renderFilterViewsHook(
      technoFilters,
      userPreferencesFactory.asApiResponse({ filterViews: [] }),
      queryClient,
    );

    await waitFor(() => {
      expect(result.current.views.canSaveCurrentView).toBe(true);
    });

    act(() => {
      expect(result.current.views.saveCurrentView("Techno shelf")).toBe(true);
    });

    await waitFor(() => {
      expect(
        sessionStorage.getItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY),
      ).toBe("firstSavedView");
    });
    expect(queryClient.getQueryData<AuthStatus>(AuthQueryKeys.all())).toEqual({
      ...authStatus,
      showSupportProjectToast: true,
    });
  });

  it("when a view name already exists, saveCurrentView shows an error and returns false", async () => {
    const existingView = createFilterView(
      "Techno shelf",
      persistedFiltersFactory.empty(),
    );
    const { result } = renderFilterViewsHook(
      technoFilters,
      userPreferencesFactory.asApiResponse({ filterViews: [existingView] }),
    );

    await waitFor(() => {
      expect(result.current.views.filterViews).toHaveLength(1);
    });

    act(() => {
      expect(result.current.views.saveCurrentView("Techno shelf")).toBe(false);
    });

    expect(mockApi.updateUserPreferences).not.toHaveBeenCalled();
    expect(toastModule.toast.error).toHaveBeenCalledWith(
      "A view with that name already exists.",
    );
  });

  it("when applyView runs, session filters match the saved view", async () => {
    const savedFilters = persistedFiltersFactory.withDefaults({
      selectedStyles: ["Deep House", "Acid"],
    });
    const savedView = createFilterView("Deep Acid", savedFilters);

    const { result } = renderFilterViewsHook(
      persistedFiltersFactory.empty(),
      userPreferencesFactory.asApiResponse({ filterViews: [savedView] }),
    );

    await waitFor(() => {
      expect(result.current.views.filterViews).toHaveLength(1);
    });

    act(() => {
      result.current.views.applyView(savedView);
    });

    expect(result.current.sessionFiltersValue.selectedStyles).toEqual([
      "Deep House",
      "Acid",
    ]);
  });

  it("when resetFilters runs, clears active session filters", async () => {
    const { result } = renderFilterViewsHook();

    await waitFor(() => {
      expect(result.current.views.hasActiveFilters).toBe(true);
    });

    act(() => {
      result.current.views.resetFilters();
    });

    expect(result.current.sessionFiltersValue.selectedStyles).toEqual([]);
    expect(result.current.views.hasActiveFilters).toBe(false);
  });

  it("when deleteView removes a saved view, persists the shorter list", async () => {
    const savedView = createFilterView("Techno", technoFilters);
    const { result } = renderFilterViewsHook(
      technoFilters,
      userPreferencesFactory.asApiResponse({ filterViews: [savedView] }),
    );

    await waitFor(() => {
      expect(result.current.views.filterViews).toHaveLength(1);
    });

    act(() => {
      result.current.views.deleteView(savedView.id);
    });

    await waitFor(() => {
      expect(mockApi.updateUserPreferences).toHaveBeenCalledWith(
        expect.objectContaining({ filterViews: [] }),
      );
    });
    expect(toastModule.toast.success).toHaveBeenCalledWith("View deleted");
  });

  it("when saveViewFromFilters would duplicate filters, shows an error", async () => {
    const savedView = createFilterView("Techno", technoFilters);
    const { result } = renderFilterViewsHook(
      persistedFiltersFactory.empty(),
      userPreferencesFactory.asApiResponse({ filterViews: [savedView] }),
    );

    await waitFor(() => {
      expect(result.current.views.filterViews).toHaveLength(1);
    });

    act(() => {
      expect(
        result.current.views.saveViewFromFilters("Another name", technoFilters),
      ).toBe(false);
    });

    expect(mockApi.updateUserPreferences).not.toHaveBeenCalled();
    expect(toastModule.toast.error).toHaveBeenCalledWith(
      "A view with these filters already exists.",
    );
  });
});
