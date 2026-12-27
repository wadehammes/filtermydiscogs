import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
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

const { api } = jest.requireMock<typeof import("src/api/urls")>("src/api/urls");
const cookies =
  jest.requireMock<typeof import("js-cookie")>("js-cookie").default;

const mockCheckAuth = jest.mocked(api.checkAuth);
const mockCookiesGet = cookies.get as jest.Mock;
const mockCookiesRemove = cookies.remove as jest.Mock;

type AuthServiceModule = typeof import("src/services/auth.service");

let checkAuthStatus: AuthServiceModule["checkAuthStatus"];
let clearAuthCookies: AuthServiceModule["clearAuthCookies"];
let clearSessionAuthCookies: AuthServiceModule["clearSessionAuthCookies"];
let clearUrlParams: AuthServiceModule["clearUrlParams"];
let getAuthUrlErrorMessage: AuthServiceModule["getAuthUrlErrorMessage"];
let getUsernameFromCookies: AuthServiceModule["getUsernameFromCookies"];
let hasAuthSuccessUrlParam: AuthServiceModule["hasAuthSuccessUrlParam"];
let normalizeAuthStatus: AuthServiceModule["normalizeAuthStatus"];
let parseAuthUrlParams: AuthServiceModule["parseAuthUrlParams"];

beforeAll(async () => {
  const module = await import("src/services/auth.service");
  checkAuthStatus = module.checkAuthStatus;
  clearAuthCookies = module.clearAuthCookies;
  clearSessionAuthCookies = module.clearSessionAuthCookies;
  clearUrlParams = module.clearUrlParams;
  getAuthUrlErrorMessage = module.getAuthUrlErrorMessage;
  getUsernameFromCookies = module.getUsernameFromCookies;
  hasAuthSuccessUrlParam = module.hasAuthSuccessUrlParam;
  normalizeAuthStatus = module.normalizeAuthStatus;
  parseAuthUrlParams = module.parseAuthUrlParams;
});

describe("auth.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCheckAuth.mockReset();
    window.history.replaceState({}, "", "/collection");
  });

  it("maps known OAuth URL error codes to user-facing copy", () => {
    expect(getAuthUrlErrorMessage("oauth_init_failed")).toBe(
      "Discogs sign-in could not start. Try again in a moment.",
    );
    expect(getAuthUrlErrorMessage("oauth_callback_invalid")).toBe(
      "Discogs sign-in was interrupted or invalid. Try connecting again.",
    );
    expect(getAuthUrlErrorMessage("oauth_callback_failed")).toBe(
      "Discogs sign-in did not complete. Try connecting again.",
    );
  });

  it("falls back for unknown error codes", () => {
    expect(getAuthUrlErrorMessage("unknown_code")).toBe(
      "Authentication failed. Try connecting again.",
    );
  });

  it("normalizes auth check fields and coerces booleans", () => {
    expect(
      normalizeAuthStatus({
        isAuthenticated: true,
        username: "",
        userId: "42",
        showSupportProjectToast: true,
      }),
    ).toEqual({
      isAuthenticated: true,
      username: null,
      userId: "42",
      avatarUrl: null,
      reconnectUsername: null,
      rateLimited: false,
      discogsUnavailable: false,
      showSupportProjectToast: true,
    });
  });

  it("keeps discogsUnavailable from the auth check response", () => {
    expect(
      normalizeAuthStatus(
        authStatusFactory.authenticated({
          rateLimited: true,
          discogsUnavailable: true,
        }),
      ).discogsUnavailable,
    ).toBe(true);
  });

  it("defaults discogsUnavailable to false when the auth check omits it", () => {
    expect(
      normalizeAuthStatus({
        isAuthenticated: false,
        username: null,
        userId: null,
      }).discogsUnavailable,
    ).toBe(false);
  });

  it("reads discogs_username from cookies", () => {
    mockCookiesGet.mockReturnValue("vinyl-head");
    expect(getUsernameFromCookies()).toBe("vinyl-head");
    expect(mockCookiesGet).toHaveBeenCalledWith("discogs_username");
  });

  it("clears session auth cookies on the client", () => {
    clearSessionAuthCookies();
    expect(mockCookiesRemove).toHaveBeenCalledWith("discogs_username");
    expect(mockCookiesRemove).toHaveBeenCalledWith("oauth_token");
    expect(mockCookiesRemove).toHaveBeenCalledWith("oauth_token_secret");
  });

  it("clears reconnect cookie when clearing all auth cookies", () => {
    clearAuthCookies();
    expect(mockCookiesRemove).toHaveBeenCalledWith(
      "discogs_reconnect_username",
    );
  });

  it("parses auth and error query params from the URL", () => {
    window.history.replaceState(
      {},
      "",
      "/?auth=success&error=oauth_init_failed",
    );
    expect(parseAuthUrlParams()).toEqual({
      authStatus: "success",
      errorStatus: "oauth_init_failed",
    });
    expect(hasAuthSuccessUrlParam()).toBe(true);
  });

  it("strips search params from the URL after OAuth redirects", () => {
    window.history.replaceState({}, "", "/collection?auth=success");
    clearUrlParams();
    expect(window.location.pathname).toBe("/collection");
    expect(window.location.search).toBe("");
  });

  it("returns normalized auth status when checkAuth succeeds", async () => {
    const payload = authStatusFactory.authenticated({
      username: "crate-digger",
      showSupportProjectToast: true,
    });
    mockCheckAuth.mockResolvedValue(payload);

    await expect(checkAuthStatus()).resolves.toEqual(payload);
    expect(mockCheckAuth).toHaveBeenCalledTimes(1);
  });

  it("returns unauthenticated status when checkAuth fails and no username cookie", async () => {
    mockCheckAuth.mockRejectedValue(new Error("network"));
    mockCookiesGet.mockReturnValue(undefined);

    await expect(checkAuthStatus()).resolves.toEqual(
      authStatusFactory.unauthenticated(),
    );
    expect(mockCheckAuth).toHaveBeenCalledTimes(1);
  });

  it("retries checkAuth once when a username cookie is still present", async () => {
    const payload = authStatusFactory.authenticated();
    mockCheckAuth
      .mockRejectedValueOnce(new Error("transient"))
      .mockResolvedValueOnce(payload);
    mockCookiesGet.mockReturnValue("crate-digger");

    await expect(checkAuthStatus()).resolves.toEqual(payload);
    expect(mockCheckAuth).toHaveBeenCalledTimes(2);
  });

  it("returns unauthenticated when retry after a username cookie also fails", async () => {
    mockCheckAuth.mockRejectedValue(new Error("still down"));
    mockCookiesGet.mockReturnValue("crate-digger");

    await expect(checkAuthStatus()).resolves.toEqual(
      authStatusFactory.unauthenticated(),
    );
    expect(mockCheckAuth).toHaveBeenCalledTimes(2);
  });

  it("retries checkAuth once when an unauthenticated response still has a username cookie", async () => {
    const payload = authStatusFactory.authenticated();
    mockCheckAuth
      .mockResolvedValueOnce(authStatusFactory.unauthenticated())
      .mockResolvedValueOnce(payload);
    mockCookiesGet.mockReturnValue("crate-digger");

    await expect(checkAuthStatus()).resolves.toEqual(payload);
    expect(mockCheckAuth).toHaveBeenCalledTimes(2);
  });

  it("returns unauthenticated when a username cookie remains after the retry", async () => {
    mockCheckAuth.mockResolvedValue(authStatusFactory.unauthenticated());
    mockCookiesGet.mockReturnValue("crate-digger");

    await expect(checkAuthStatus()).resolves.toEqual(
      authStatusFactory.unauthenticated(),
    );
    expect(mockCheckAuth).toHaveBeenCalledTimes(2);
  });
});
