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
});
