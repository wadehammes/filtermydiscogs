import { beforeEach, describe, expect, it } from "@jest/globals";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { api } from "src/api/urls";
import { SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY } from "src/constants/supportProjectToast.constants";
import { AuthProvider, type AuthState } from "src/context/auth.context";
import { CrateProvider } from "src/context/crate.context";
import { AuthQueryKeys } from "src/hooks/queries/querykeys.constants";
import type { AuthStatus } from "src/services/auth.service";
import {
  checkAuthStatus,
  clearAuthCookies,
  clearUrlParams,
  getUsernameFromCookies,
  parseAuthUrlParams,
} from "src/services/auth.service";
import { authStatusFactory } from "src/tests/factories/AuthStatus.factory";
import { authUrlParamsFactory } from "src/tests/factories/AuthUrlParams.factory";
import { crateFactory } from "src/tests/factories/Crate.factory";
import { crateMutationSuccessFactory } from "src/tests/factories/CrateMutationSuccess.factory";
import { cratesResponseFactory } from "src/tests/factories/CratesResponse.factory";
import { crateWithCountFactory } from "src/tests/factories/CrateWithCount.factory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";
import { createCrateResponseFactory } from "src/tests/factories/CreateCrateResponse.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { setupMockMatchMedia } from "src/tests/mocks/mockMatchMedia.mock";
import {
  testAuthenticatedAuthState,
  testUnauthenticatedAuthState,
} from "src/tests/utils/testAuthStates";
import { createTestQueryClient } from "src/tests/utils/testQueryClient";
import { act, renderHook, waitFor } from "test-utils";
import { useCrate } from "./crate.context";

jest.mock("src/api/urls");
jest.mock("src/services/auth.service");
jest.mock("src/analytics/productAnalyticsEvents", () => ({
  trackCrateCleared: jest.fn(),
  trackCrateCreated: jest.fn(),
  trackCrateDeleted: jest.fn(),
  trackCrateNotesSaved: jest.fn(),
  trackCratePackedCleared: jest.fn(),
  trackCratePackingEnabled: jest.fn(),
  trackCrateReleaseAdded: jest.fn(),
  trackCrateReleaseRemoved: jest.fn(),
  trackCrateVisibilityChanged: jest.fn(),
  trackReleasePacked: jest.fn(),
}));
jest.mock("src/utils/toast", () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
    dismiss: jest.fn(),
  },
}));

const mockApi = jest.mocked(api);
const mockGetUsernameFromCookies = jest.mocked(getUsernameFromCookies);
const mockCheckAuthStatus = jest.mocked(checkAuthStatus);
const mockParseAuthUrlParams = jest.mocked(parseAuthUrlParams);
const mockClearAuthCookies = jest.mocked(clearAuthCookies);
const mockClearUrlParams = jest.mocked(clearUrlParams);

const apiError = new Error("API request failed");

describe("CrateProvider", () => {
  let queryClient: QueryClient;

  const renderCrateHook = (
    authInitialState: AuthState = testAuthenticatedAuthState,
  ) =>
    renderHook(() => useCrate(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          <AuthProvider initialState={authInitialState} skipInitialAuthCheck>
            <CrateProvider>{children}</CrateProvider>
          </AuthProvider>
        </QueryClientProvider>
      ),
    });

  const createAuthTransitionWrapper = (authState: {
    authenticated: boolean;
  }) => {
    return ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider
          initialState={
            authState.authenticated
              ? testAuthenticatedAuthState
              : testUnauthenticatedAuthState
          }
          skipInitialAuthCheck
        >
          <CrateProvider>{children}</CrateProvider>
        </AuthProvider>
      </QueryClientProvider>
    );
  };

  beforeEach(() => {
    queryClient = createTestQueryClient();
    jest.clearAllMocks();
    localStorage.clear();
    setupMockMatchMedia();

    mockGetUsernameFromCookies.mockReturnValue("testuser");
    mockCheckAuthStatus.mockResolvedValue(authStatusFactory.authenticated());
    mockParseAuthUrlParams.mockReturnValue(authUrlParamsFactory.empty());
    mockClearAuthCookies.mockImplementation(() => {});
    mockClearUrlParams.mockImplementation(() => {});

    mockApiResponse(
      true,
      mockApi.crates,
      cratesResponseFactory.empty(),
      apiError,
    );
    mockApiResponse(
      true,
      mockApi.crate,
      crateWithReleasesResponseFactory.empty({ user_id: 123 }),
      apiError,
    );
    mockApiResponse(
      true,
      mockApi.createCrate,
      createCrateResponseFactory.named("New Crate"),
      apiError,
    );
    mockApiResponse(
      true,
      mockApi.updateCrate,
      createCrateResponseFactory.forCrate(
        crateFactory.named("Updated Crate", { id: "crate-1" }),
      ),
      apiError,
    );
    mockApiResponse(true, mockApi.deleteCrate, undefined, apiError);
    mockApiResponse(
      true,
      mockApi.addReleaseToCrate,
      crateMutationSuccessFactory.build(),
      apiError,
    );
    mockApiResponse(
      true,
      mockApi.removeReleaseFromCrate,
      crateMutationSuccessFactory.build(),
      apiError,
    );
    mockApiResponse(
      true,
      mockApi.syncCrates,
      crateMutationSuccessFactory.sync(0),
      apiError,
    );
  });

  it("provides initial state", async () => {
    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current).not.toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.crates).toEqual([]);
    expect(result.current.activeCrateId).toBeNull();
    expect(result.current.selectedReleases).toEqual([]);
    expect(result.current.isDrawerOpen).toBe(false);
  });

  it("provides crates from api.crates", async () => {
    const mockCrates = crateWithCountFactory.buildList(3);
    mockApiResponse(
      true,
      mockApi.crates,
      cratesResponseFactory.withCrates(mockCrates),
      apiError,
    );

    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current).not.toBeNull();
      expect(result.current.isLoading).toBe(false);
      expect(result.current.crates).toEqual(mockCrates);
    });
  });

  it("sets active crate to default crate when crates are loaded", async () => {
    const mockCrates = [
      crateFactory.build({ id: "crate-1", is_default: false }),
      crateFactory.build({ id: "crate-2", is_default: true }),
    ];
    mockApiResponse(
      true,
      mockApi.crates,
      cratesResponseFactory.withCrates(mockCrates),
      apiError,
    );

    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current).not.toBeNull();
      expect(result.current.isLoading).toBe(false);
      expect(result.current.activeCrateId).toBe("crate-2");
    });
  });

  it("selects crate", async () => {
    const mockCrates = [
      crateWithCountFactory.build({ id: "crate-1", is_default: false }),
      crateWithCountFactory.build({ id: "crate-2", is_default: true }),
    ];
    mockApi.crates.mockResolvedValue(
      cratesResponseFactory.withCrates(mockCrates),
    );

    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current).not.toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.selectCrate("crate-1");
    });

    await waitFor(() => {
      expect(result.current.activeCrateId).toBe("crate-1");
    });
  });

  it("defers crate fetches until auth check completes after login", async () => {
    const mockReleases = releaseFactory.buildList(2);
    const mockCrate = crateFactory.build({ id: "crate-2", is_default: true });
    const mockCrates = [
      crateWithCountFactory.build({
        id: "crate-2",
        is_default: true,
        releaseCount: 2,
      }),
    ];

    mockApi.crates.mockResolvedValue(
      cratesResponseFactory.withCrates(mockCrates),
    );
    mockApi.crate.mockResolvedValue(
      crateWithReleasesResponseFactory.withReleases(mockCrate, mockReleases),
    );

    const authStateRef = {
      current: {
        ...testAuthenticatedAuthState,
        isCheckingAuth: true,
      },
    };
    const { result, rerender } = renderHook(() => useCrate(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          <AuthProvider
            initialState={authStateRef.current}
            skipInitialAuthCheck
          >
            <CrateProvider>{children}</CrateProvider>
          </AuthProvider>
        </QueryClientProvider>
      ),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockApi.crates).not.toHaveBeenCalled();
    expect(mockApi.crate).not.toHaveBeenCalled();

    authStateRef.current = {
      ...testAuthenticatedAuthState,
      isCheckingAuth: false,
    };
    rerender();

    await waitFor(() => {
      expect(result.current.activeCrateId).toBe("crate-2");
      expect(result.current.selectedReleases).toEqual(mockReleases);
    });
  });

  it("loads active crate releases after first login", async () => {
    const mockReleases = releaseFactory.buildList(2);
    const mockCrate = crateFactory.build({ id: "crate-2", is_default: true });
    const mockCrates = [
      crateWithCountFactory.build({
        id: "crate-2",
        is_default: true,
        releaseCount: 2,
      }),
    ];

    mockApi.crates.mockResolvedValue(
      cratesResponseFactory.withCrates(mockCrates),
    );
    mockApi.crate.mockResolvedValue(
      crateWithReleasesResponseFactory.withReleases(mockCrate, mockReleases),
    );

    const authState = { authenticated: false };
    const { result, rerender } = renderHook(() => useCrate(), {
      wrapper: createAuthTransitionWrapper(authState),
    });

    authState.authenticated = true;
    rerender();

    await waitFor(() => {
      expect(result.current.activeCrateId).toBe("crate-2");
      expect(result.current.selectedReleases).toEqual(mockReleases);
    });
  });

  it("resets drawer to open on desktop login", async () => {
    setupMockMatchMedia({ desktop: true });

    const authState = { authenticated: false };
    const { result, rerender } = renderHook(() => useCrate(), {
      wrapper: createAuthTransitionWrapper(authState),
    });

    await waitFor(() => {
      expect(result.current).not.toBeNull();
    });

    act(() => {
      result.current.closeDrawer();
    });
    expect(result.current.isDrawerOpen).toBe(false);

    authState.authenticated = true;
    rerender();

    await waitFor(() => {
      expect(result.current.isDrawerOpen).toBe(true);
    });
  });

  it("resets drawer to closed on mobile login", async () => {
    setupMockMatchMedia({ desktop: false });

    const authState = { authenticated: false };
    const { result, rerender } = renderHook(() => useCrate(), {
      wrapper: createAuthTransitionWrapper(authState),
    });

    await waitFor(() => {
      expect(result.current).not.toBeNull();
    });

    act(() => {
      result.current.openDrawer();
    });
    expect(result.current.isDrawerOpen).toBe(true);

    authState.authenticated = true;
    rerender();

    await waitFor(() => {
      expect(result.current.isDrawerOpen).toBe(false);
    });
  });

  it("toggles drawer", async () => {
    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current).not.toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isDrawerOpen).toBe(false);

    act(() => {
      result.current.toggleDrawer();
    });

    await waitFor(() => {
      expect(result.current.isDrawerOpen).toBe(true);
    });

    act(() => {
      result.current.toggleDrawer();
    });

    await waitFor(() => {
      expect(result.current.isDrawerOpen).toBe(false);
    });
  });

  it("opens and closes drawer", async () => {
    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current).not.toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.openDrawer();
    });

    await waitFor(() => {
      expect(result.current.isDrawerOpen).toBe(true);
    });

    act(() => {
      result.current.closeDrawer();
    });

    await waitFor(() => {
      expect(result.current.isDrawerOpen).toBe(false);
    });
  });

  it("provides selected releases from active crate", async () => {
    const mockReleases = releaseFactory.buildList(2);
    const mockCrate = crateFactory.build({ id: "crate-1" });

    mockApiResponse(
      true,
      mockApi.crates,
      cratesResponseFactory.withCrate(
        crateWithCountFactory.build({ id: "crate-1" }),
      ),
      apiError,
    );
    mockApiResponse(
      true,
      mockApi.crate,
      crateWithReleasesResponseFactory.withReleases(mockCrate, mockReleases),
      apiError,
    );

    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current).not.toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.selectCrate("crate-1");
    });

    await waitFor(() => {
      expect(result.current.selectedReleases).toEqual(mockReleases);
    });
  });

  it("checks if release is in crate", async () => {
    const mockRelease = releaseFactory.build({ instance_id: "release-1" });
    const mockCrate = crateFactory.build({ id: "crate-1" });

    mockApiResponse(
      true,
      mockApi.crates,
      cratesResponseFactory.withCrate(
        crateWithCountFactory.build({ id: "crate-1" }),
      ),
      apiError,
    );
    mockApiResponse(
      true,
      mockApi.crate,
      crateWithReleasesResponseFactory.withReleases(mockCrate, [mockRelease]),
      apiError,
    );

    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current).not.toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.selectCrate("crate-1");
    });

    await waitFor(() => {
      expect(result.current.isInCrate("release-1")).toBe(true);
      expect(result.current.isInCrate("release-2")).toBe(false);
    });
  });

  it("creates crate and sets it as active", async () => {
    const mockCreatedCrate = crateFactory.named("New Crate");
    mockApiResponse(
      true,
      mockApi.createCrate,
      createCrateResponseFactory.forCrate(mockCreatedCrate),
      apiError,
    );
    mockApiResponse(
      true,
      mockApi.crates,
      cratesResponseFactory.withCrate(
        crateWithCountFactory.fromCrate(mockCreatedCrate),
      ),
      apiError,
    );

    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current).not.toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.createCrate("New Crate");
    });

    expect(mockApi.createCrate).toHaveBeenCalledWith("New Crate");

    await waitFor(() => {
      expect(result.current.activeCrateId).toBe("new-crate");
    });
  });

  it("when updateCrate returns support toast fields, updates auth cache and session", async () => {
    const activeCrate = crateFactory.build({
      id: "crate-1",
      is_default: true,
      private: true,
    });
    mockApiResponse(
      true,
      mockApi.crates,
      cratesResponseFactory.withCrates([
        crateWithCountFactory.fromCrate(activeCrate),
      ]),
      apiError,
    );
    mockApiResponse(
      true,
      mockApi.updateCrate,
      {
        ...createCrateResponseFactory.forCrate(
          crateFactory.build({ ...activeCrate, private: false }),
        ),
        showSupportProjectToast: true,
        supportProjectToastContext: "firstPublicShare",
      },
      apiError,
    );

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

    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.updateCrate("crate-1", { private: false });
    });

    expect(
      sessionStorage.getItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY),
    ).toBe("firstPublicShare");
    expect(queryClient.getQueryData<AuthStatus>(AuthQueryKeys.all())).toEqual({
      ...authStatus,
      showSupportProjectToast: true,
    });
  });

  it("refetches crate detail when release count and loaded releases disagree", async () => {
    const existingRelease = releaseFactory.build({ instance_id: "release-1" });
    const addedRelease = releaseFactory.build({ instance_id: "release-2" });
    const activeCrate = crateFactory.build({
      id: "crate-1",
      is_default: true,
    });
    const otherCrate = crateFactory.build({
      id: "crate-2",
      is_default: false,
    });

    mockApi.crates.mockResolvedValue(
      cratesResponseFactory.withCrates([
        crateWithCountFactory.build({
          id: "crate-1",
          is_default: true,
          releaseCount: 0,
        }),
        crateWithCountFactory.build({
          id: "crate-2",
          is_default: false,
          releaseCount: 1,
        }),
      ]),
    );

    mockApi.crate.mockImplementation(async (crateId: string) => {
      if (crateId === "crate-1") {
        return crateWithReleasesResponseFactory.withReleases(activeCrate, []);
      }

      return crateWithReleasesResponseFactory.withReleases(otherCrate, [
        existingRelease,
        addedRelease,
      ]);
    });

    const { result } = renderCrateHook();

    await waitFor(() => {
      expect(result.current.activeCrateId).toBe("crate-1");
    });

    mockApi.crate.mockClear();

    await act(async () => {
      result.current.addReleaseToCrate("crate-2", addedRelease);
    });

    await waitFor(() => {
      expect(
        result.current.crates.find((crate) => crate.id === "crate-2")
          ?.releaseCount,
      ).toBe(2);
    });

    act(() => {
      result.current.selectCrate("crate-2");
    });

    await waitFor(() => {
      expect(result.current.selectedReleases).toHaveLength(2);
    });

    expect(mockApi.crate).toHaveBeenCalledWith("crate-2");
  });

  it("throws error when useCrate is used outside CrateProvider", () => {
    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    expect(() => {
      renderHook(() => useCrate(), {
        wrapper: ({ children }) => (
          <QueryClientProvider client={queryClient}>
            {children}
          </QueryClientProvider>
        ),
      });
    }).toThrow("useCrate must be used within a CrateProvider");

    consoleSpy.mockRestore();
  });
});
