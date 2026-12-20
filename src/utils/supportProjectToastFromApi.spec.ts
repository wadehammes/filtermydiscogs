import { describe, expect, it } from "@jest/globals";
import { QueryClient } from "@tanstack/react-query";
import { SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY } from "src/constants/supportProjectToast.constants";
import { AuthQueryKeys } from "src/hooks/queries/querykeys.constants";
import type { AuthStatus } from "src/services/auth.service";
import { applySupportProjectToastFromApi } from "src/utils/supportProjectToastFromApi";

describe("applySupportProjectToastFromApi", () => {
  it("when the API marks a toast, sets auth cache and stores context in session", () => {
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

    applySupportProjectToastFromApi(queryClient, {
      showSupportProjectToast: true,
      supportProjectToastContext: "collectionAsk",
    });

    expect(queryClient.getQueryData<AuthStatus>(AuthQueryKeys.all())).toEqual({
      ...authStatus,
      showSupportProjectToast: true,
    });
    expect(
      sessionStorage.getItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY),
    ).toBe("collectionAsk");
  });

  it("when showSupportProjectToast is not true, leaves auth cache and session unchanged", () => {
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
    sessionStorage.setItem(
      SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY,
      "firstPlaylist",
    );

    applySupportProjectToastFromApi(queryClient, {
      showSupportProjectToast: false,
    });

    expect(queryClient.getQueryData(AuthQueryKeys.all())).toEqual(authStatus);
    expect(
      sessionStorage.getItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY),
    ).toBe("firstPlaylist");
  });

  it("when the toast flag is true without a context, clears session to default", () => {
    const queryClient = new QueryClient();
    sessionStorage.setItem(
      SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY,
      "collectionAsk",
    );

    applySupportProjectToastFromApi(queryClient, {
      showSupportProjectToast: true,
    });

    expect(
      sessionStorage.getItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY),
    ).toBeNull();
  });

  it("when auth cache is empty, still stores toast context without throwing", () => {
    const queryClient = new QueryClient();

    applySupportProjectToastFromApi(queryClient, {
      showSupportProjectToast: true,
      supportProjectToastContext: "firstSavedView",
    });

    expect(queryClient.getQueryData(AuthQueryKeys.all())).toBeUndefined();
    expect(
      sessionStorage.getItem(SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY),
    ).toBe("firstSavedView");
  });
});
