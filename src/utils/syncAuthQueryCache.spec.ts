import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { QueryClient } from "@tanstack/react-query";
import { AuthQueryKeys } from "src/hooks/queries/querykeys.constants";
import { authStatusFactory } from "src/tests/factories/AuthStatus.factory";

jest.mock("src/api/urls", () => ({
  api: {
    checkAuth: jest.fn(),
  },
}));

jest.mock("js-cookie", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    remove: jest.fn(),
  },
}));

type SyncAuthModule = typeof import("src/utils/syncAuthQueryCache");

let isUnauthorizedClientError: SyncAuthModule["isUnauthorizedClientError"];
let syncAuthQueryCache: SyncAuthModule["syncAuthQueryCache"];
let syncAuthQueryCacheOnUnauthorized: SyncAuthModule["syncAuthQueryCacheOnUnauthorized"];

const { api } = jest.requireMock<typeof import("src/api/urls")>("src/api/urls");
const cookies =
  jest.requireMock<typeof import("js-cookie")>("js-cookie").default;
const mockCookiesGet = cookies.get as jest.Mock;

beforeAll(async () => {
  const module = await import("src/utils/syncAuthQueryCache");
  isUnauthorizedClientError = module.isUnauthorizedClientError;
  syncAuthQueryCache = module.syncAuthQueryCache;
  syncAuthQueryCacheOnUnauthorized = module.syncAuthQueryCacheOnUnauthorized;
});

beforeEach(() => {
  mockCookiesGet.mockReturnValue(undefined);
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
    jest.mocked(api.checkAuth).mockResolvedValue(
      authStatusFactory.unauthenticated({
        reconnectUsername: "crate-digger",
      }),
    );

    await syncAuthQueryCacheOnUnauthorized(
      queryClient,
      new Error("Unauthorized"),
    );

    expect(api.checkAuth).toHaveBeenCalled();
    expect(queryClient.getQueryData(AuthQueryKeys.all())).toEqual(
      authStatusFactory.unauthenticated({
        reconnectUsername: "crate-digger",
      }),
    );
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
    jest.mocked(api.checkAuth).mockResolvedValue(
      authStatusFactory.authenticated({
        username: "crate-digger",
        userId: "42",
        avatarUrl: null,
        reconnectUsername: null,
      }),
    );

    await syncAuthQueryCache(queryClient);

    expect(queryClient.getQueryData(AuthQueryKeys.all())).toEqual(
      authStatusFactory.authenticated({
        username: "crate-digger",
        userId: "42",
        avatarUrl: null,
        reconnectUsername: null,
        rateLimited: false,
        discogsUnavailable: false,
        showSupportProjectToast: false,
      }),
    );
  });

  it("retries auth check when a 401 recheck is unauthenticated but the username cookie remains", async () => {
    const queryClient = new QueryClient();
    const authenticated = authStatusFactory.authenticated({
      username: "crate-digger",
    });
    mockCookiesGet.mockReturnValue("crate-digger");
    jest
      .mocked(api.checkAuth)
      .mockResolvedValueOnce(authStatusFactory.unauthenticated())
      .mockResolvedValueOnce(authenticated);

    await expect(syncAuthQueryCache(queryClient)).resolves.toEqual(
      authenticated,
    );
    expect(api.checkAuth).toHaveBeenCalledTimes(2);
    expect(queryClient.getQueryData(AuthQueryKeys.all())).toEqual(
      authenticated,
    );
  });
});
