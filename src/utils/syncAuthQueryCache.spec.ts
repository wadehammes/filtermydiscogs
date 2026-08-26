import { beforeAll, describe, expect, it, jest } from "@jest/globals";
import { QueryClient } from "@tanstack/react-query";
import { AuthQueryKeys } from "src/hooks/queries/querykeys.constants";

jest.mock("src/api/urls", () => ({
  api: {
    checkAuth: jest.fn(),
  },
}));

type SyncAuthModule = typeof import("src/utils/syncAuthQueryCache");

let isUnauthorizedClientError: SyncAuthModule["isUnauthorizedClientError"];
let syncAuthQueryCache: SyncAuthModule["syncAuthQueryCache"];
let syncAuthQueryCacheOnUnauthorized: SyncAuthModule["syncAuthQueryCacheOnUnauthorized"];

const { api } = jest.requireMock<typeof import("src/api/urls")>("src/api/urls");

beforeAll(async () => {
  const module = await import("src/utils/syncAuthQueryCache");
  isUnauthorizedClientError = module.isUnauthorizedClientError;
  syncAuthQueryCache = module.syncAuthQueryCache;
  syncAuthQueryCacheOnUnauthorized = module.syncAuthQueryCacheOnUnauthorized;
});

describe("isUnauthorizedClientError", () => {
  it("when message is Unauthorized, returns true", () => {
    expect(isUnauthorizedClientError(new Error("Unauthorized"))).toBe(true);
  });

  it("when message is not auth-related, returns false", () => {
    expect(isUnauthorizedClientError(new Error("Failed"))).toBe(false);
  });
});

describe("syncAuthQueryCacheOnUnauthorized", () => {
  it("when error is unauthorized, refreshes auth query cache", async () => {
    const queryClient = new QueryClient();
    jest.mocked(api.checkAuth).mockResolvedValue({
      isAuthenticated: false,
      username: null,
      userId: null,
      avatarUrl: null,
      reconnectUsername: "crate-digger",
    });

    await syncAuthQueryCacheOnUnauthorized(
      queryClient,
      new Error("Unauthorized"),
    );

    expect(api.checkAuth).toHaveBeenCalled();
    expect(queryClient.getQueryData(AuthQueryKeys.all())).toEqual({
      isAuthenticated: false,
      username: null,
      userId: null,
      avatarUrl: null,
      reconnectUsername: "crate-digger",
      rateLimited: false,
      discogsUnavailable: false,
      showSupportProjectToast: false,
    });
  });

  it("when error is not unauthorized, leaves auth cache unchanged", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(AuthQueryKeys.all(), { isAuthenticated: true });

    await syncAuthQueryCacheOnUnauthorized(queryClient, new Error("timeout"));

    expect(api.checkAuth).not.toHaveBeenCalled();
  });
});

describe("syncAuthQueryCache", () => {
  it("writes normalized auth status to the query client", async () => {
    const queryClient = new QueryClient();
    jest.mocked(api.checkAuth).mockResolvedValue({
      isAuthenticated: true,
      username: "crate-digger",
      userId: "42",
      avatarUrl: null,
      reconnectUsername: null,
    });

    await syncAuthQueryCache(queryClient);

    expect(queryClient.getQueryData(AuthQueryKeys.all())).toEqual({
      isAuthenticated: true,
      username: "crate-digger",
      userId: "42",
      avatarUrl: null,
      reconnectUsername: null,
      rateLimited: false,
      discogsUnavailable: false,
      showSupportProjectToast: false,
    });
  });
});
