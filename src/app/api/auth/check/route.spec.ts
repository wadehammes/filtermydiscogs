import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import {
  DISCOGS_RATE_LIMIT_RETRY_AFTER_SECONDS,
  DISCOGS_UPSTREAM_UNAVAILABLE_MESSAGE,
} from "src/lib/discogs-api-error";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

jest.mock("src/lib/auth-request", () => {
  const actual = jest.requireActual<typeof import("src/lib/auth-request")>(
    "src/lib/auth-request",
  );

  return {
    ...actual,
    getVerifiedUserFromRequest: jest.fn(),
    getDisplayIdentityFromCookies: jest.fn(),
    getStoredReconnectUsername: jest.fn(),
    getVerifiedUserFromStoredTokens: jest.fn(),
  };
});

jest.mock("src/lib/user.server", () => ({
  readSupportProjectToastEligibleBestEffort: jest.fn(),
  touchUserLastSeenBestEffort: jest.fn(),
}));

jest.mock("src/lib/user-profile.server", () => ({
  resolveDiscogsAvatarUrlBestEffort: jest.fn(),
}));

jest.mock("src/lib/api-helpers", () => ({
  logSanitizedApiRouteFailure: jest.fn(),
}));

type RouteModule = typeof import("src/app/api/auth/check/route");
type AuthRequestModule = typeof import("src/lib/auth-request");
type UserServerModule = typeof import("src/lib/user.server");
type UserProfileModule = typeof import("src/lib/user-profile.server");

let Get: RouteModule["GET"];
let mockGetVerifiedUserFromRequest: jest.MockedFunction<
  AuthRequestModule["getVerifiedUserFromRequest"]
>;
let mockGetDisplayIdentityFromCookies: jest.MockedFunction<
  AuthRequestModule["getDisplayIdentityFromCookies"]
>;
let mockGetStoredReconnectUsername: jest.MockedFunction<
  AuthRequestModule["getStoredReconnectUsername"]
>;
let mockGetVerifiedUserFromStoredTokens: jest.MockedFunction<
  AuthRequestModule["getVerifiedUserFromStoredTokens"]
>;
let mockReadSupportProjectToastEligibleBestEffort: jest.MockedFunction<
  UserServerModule["readSupportProjectToastEligibleBestEffort"]
>;
let mockTouchUserLastSeenBestEffort: jest.MockedFunction<
  UserServerModule["touchUserLastSeenBestEffort"]
>;
let mockResolveDiscogsAvatarUrlBestEffort: jest.MockedFunction<
  UserProfileModule["resolveDiscogsAvatarUrlBestEffort"]
>;

const createRequest = (cookies: Record<string, string> = {}) =>
  new NextRequest("http://localhost/api/auth/check", {
    headers: {
      cookie: Object.entries(cookies)
        .map(([key, value]) => `${key}=${value}`)
        .join("; "),
    },
  });

const createRateLimitError = () =>
  NextResponse.json(
    {
      error: "Discogs rate limit exceeded. Please try again shortly.",
    },
    {
      status: 503,
      headers: {
        "Retry-After": String(DISCOGS_RATE_LIMIT_RETRY_AFTER_SECONDS),
      },
    },
  );

beforeAll(async () => {
  const [routeModule, authRequest, userServer, userProfile] = await Promise.all(
    [
      import("src/app/api/auth/check/route"),
      import("src/lib/auth-request"),
      import("src/lib/user.server"),
      import("src/lib/user-profile.server"),
    ],
  );

  Get = routeModule.GET;
  mockGetVerifiedUserFromRequest = jest.mocked(
    authRequest.getVerifiedUserFromRequest,
  );
  mockGetDisplayIdentityFromCookies = jest.mocked(
    authRequest.getDisplayIdentityFromCookies,
  );
  mockGetStoredReconnectUsername = jest.mocked(
    authRequest.getStoredReconnectUsername,
  );
  mockGetVerifiedUserFromStoredTokens = jest.mocked(
    authRequest.getVerifiedUserFromStoredTokens,
  );
  mockReadSupportProjectToastEligibleBestEffort = jest.mocked(
    userServer.readSupportProjectToastEligibleBestEffort,
  );
  mockTouchUserLastSeenBestEffort = jest.mocked(
    userServer.touchUserLastSeenBestEffort,
  );
  mockResolveDiscogsAvatarUrlBestEffort = jest.mocked(
    userProfile.resolveDiscogsAvatarUrlBestEffort,
  );
});

describe("GET /api/auth/check", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockReadSupportProjectToastEligibleBestEffort.mockResolvedValue(false);
    mockResolveDiscogsAvatarUrlBestEffort.mockResolvedValue(null);
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
  });

  it("returns authenticated session when OAuth verification succeeds", async () => {
    mockGetVerifiedUserFromRequest.mockResolvedValue(
      verifiedDiscogsUserFactory.asVerifiedResult({
        userId: 42,
        username: "crate-digger",
      }),
    );
    mockReadSupportProjectToastEligibleBestEffort.mockResolvedValue(true);
    mockResolveDiscogsAvatarUrlBestEffort.mockResolvedValue(
      "https://i.discogs.com/avatar.jpeg",
    );

    const response = await Get(createRequest());

    expect(response.status).toBe(200);
    expect(mockReadSupportProjectToastEligibleBestEffort).toHaveBeenCalledWith(
      42,
    );
    expect(mockTouchUserLastSeenBestEffort).toHaveBeenCalledWith(42);
    expect(mockResolveDiscogsAvatarUrlBestEffort).toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      isAuthenticated: true,
      username: "crate-digger",
      userId: "42",
      avatarUrl: "https://i.discogs.com/avatar.jpeg",
      rateLimited: false,
      discogsUnavailable: false,
      reconnectUsername: null,
      showSupportProjectToast: true,
    });
  });

  it("returns cookie-based identity when Discogs is rate limited", async () => {
    mockGetVerifiedUserFromRequest.mockResolvedValue({
      error: createRateLimitError(),
    });
    mockGetDisplayIdentityFromCookies.mockReturnValue(
      verifiedDiscogsUserFactory.build({
        userId: 42,
        username: "crate-digger",
      }),
    );
    mockReadSupportProjectToastEligibleBestEffort.mockResolvedValue(true);

    const response = await Get(createRequest());

    expect(response.status).toBe(200);
    expect(response.headers.get("Retry-After")).toBe("60");
    expect(mockReadSupportProjectToastEligibleBestEffort).toHaveBeenCalledWith(
      42,
    );
    await expect(response.json()).resolves.toEqual({
      isAuthenticated: true,
      username: "crate-digger",
      userId: "42",
      avatarUrl: null,
      rateLimited: true,
      discogsUnavailable: false,
      reconnectUsername: null,
      showSupportProjectToast: true,
    });
  });

  it("keeps the cookie-based identity signed in when Discogs is down", async () => {
    mockGetVerifiedUserFromRequest.mockResolvedValue({
      error: NextResponse.json(
        { error: DISCOGS_UPSTREAM_UNAVAILABLE_MESSAGE },
        { status: 502 },
      ),
    });
    mockGetDisplayIdentityFromCookies.mockReturnValue(
      verifiedDiscogsUserFactory.build({
        userId: 42,
        username: "crate-digger",
      }),
    );

    const response = await Get(createRequest());

    expect(response.status).toBe(200);
    expect(mockGetVerifiedUserFromStoredTokens).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      isAuthenticated: true,
      username: "crate-digger",
      userId: "42",
      avatarUrl: null,
      rateLimited: true,
      discogsUnavailable: true,
      reconnectUsername: null,
      showSupportProjectToast: false,
    });
  });

  it("keeps cookie-based identity when auth check throws unexpectedly", async () => {
    const { logSanitizedApiRouteFailure } = await import("src/lib/api-helpers");
    mockGetVerifiedUserFromRequest.mockRejectedValue(
      new Error("Failed to connect to upstream database"),
    );
    mockGetDisplayIdentityFromCookies.mockReturnValue(
      verifiedDiscogsUserFactory.build({
        userId: 42,
        username: "crate-digger",
      }),
    );

    const response = await Get(createRequest());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      isAuthenticated: true,
      username: "crate-digger",
      userId: "42",
      avatarUrl: null,
      rateLimited: false,
      discogsUnavailable: false,
      reconnectUsername: null,
      showSupportProjectToast: false,
    });
    expect(logSanitizedApiRouteFailure).toHaveBeenCalledWith(
      "/api/auth/check",
      expect.any(Error),
      "Auth check error:",
    );
  });

  it("returns unauthenticated when verification fails", async () => {
    mockGetVerifiedUserFromRequest.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });
    mockGetStoredReconnectUsername.mockReturnValue(null);
    mockGetVerifiedUserFromStoredTokens.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Get(createRequest());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      isAuthenticated: false,
      username: null,
      userId: null,
      avatarUrl: null,
      rateLimited: false,
      discogsUnavailable: false,
      reconnectUsername: null,
      showSupportProjectToast: false,
    });
  });

  it("does not clear preserved OAuth cookies when the app session cookie is missing", async () => {
    mockGetVerifiedUserFromRequest.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });
    mockGetStoredReconnectUsername.mockReturnValue("crate-digger");

    const response = await Get(
      createRequest({
        discogs_access_token: "token",
        discogs_access_token_secret: "secret",
        discogs_reconnect_username: "crate-digger",
      }),
    );

    expect(response.status).toBe(200);
    expect(response.cookies.get("discogs_access_token")).toBeUndefined();
    expect(response.cookies.get("discogs_access_token_secret")).toBeUndefined();
    expect(response.cookies.get("discogs_session")).toBeUndefined();
    expect(response.cookies.get("discogs_reconnect_username")).toBeUndefined();
    await expect(response.json()).resolves.toEqual({
      isAuthenticated: false,
      username: null,
      userId: null,
      avatarUrl: null,
      rateLimited: false,
      discogsUnavailable: false,
      reconnectUsername: "crate-digger",
      showSupportProjectToast: false,
    });
  });

  it("clears invalid session cookies when an active session fails verification", async () => {
    mockGetVerifiedUserFromRequest.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });
    mockGetStoredReconnectUsername.mockReturnValue(null);
    mockGetVerifiedUserFromStoredTokens.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Get(
      createRequest({
        discogs_session: "1",
        discogs_username: "crate-digger",
        discogs_access_token: "token",
        discogs_access_token_secret: "secret",
      }),
    );

    expect(response.status).toBe(200);
    expect(response.cookies.get("discogs_access_token")?.value).toBe("");
    expect(response.cookies.get("discogs_access_token_secret")?.value).toBe("");
    expect(response.cookies.get("discogs_session")?.value).toBe("");
    expect(response.cookies.get("discogs_username")?.value).toBe("");
    expect(response.cookies.get("discogs_reconnect_username")?.value).toBe(
      "crate-digger",
    );
  });

  it("returns reconnect username from stored tokens when session expired", async () => {
    mockGetVerifiedUserFromRequest.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });
    mockGetStoredReconnectUsername.mockReturnValue(null);
    mockGetVerifiedUserFromStoredTokens.mockResolvedValue(
      verifiedDiscogsUserFactory.asVerifiedResult({
        userId: 42,
        username: "crate-digger",
      }),
    );

    const response = await Get(createRequest());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      isAuthenticated: false,
      username: null,
      userId: null,
      avatarUrl: null,
      rateLimited: false,
      discogsUnavailable: false,
      reconnectUsername: "crate-digger",
      showSupportProjectToast: false,
    });
  });

  it("prefers reconnect cookie over stored token lookup", async () => {
    mockGetVerifiedUserFromRequest.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });
    mockGetStoredReconnectUsername.mockReturnValue("saved-account");

    const response = await Get(createRequest());

    expect(mockGetVerifiedUserFromStoredTokens).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      isAuthenticated: false,
      username: null,
      userId: null,
      avatarUrl: null,
      rateLimited: false,
      discogsUnavailable: false,
      reconnectUsername: "saved-account",
      showSupportProjectToast: false,
    });
  });
});
