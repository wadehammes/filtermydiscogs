import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

jest.mock("src/lib/auth-route-guards", () => ({
  enforceAuthRouteIpRateLimit: jest.fn(() => null),
}));

jest.mock("src/lib/api-helpers", () => ({
  logSanitizedApiRouteFailure: jest.fn(),
}));

jest.mock("src/lib/auth-request", () => ({
  clearDiscogsSessionCookie: jest.fn(),
  clearReconnectUsernameCookie: jest.fn(),
  getVerifiedUserFromStoredTokens: jest.fn(),
  isDiscogsVerificationUnavailable: jest.fn(() => false),
  syncIdentityCookies: jest.fn(),
}));

jest.mock("src/lib/runLoginSideEffectsAfterLogin.server", () => ({
  runLoginSideEffectsAfterLoginWithLoggedFailure: jest.fn(),
}));

jest.mock("src/lib/user.server", () => ({
  recordDiscogsLogin: jest.fn(),
}));

jest.mock("src/services/discogs-oauth.service", () => ({
  discogsOAuthService: {
    getRequestToken: jest.fn(),
    getAuthorizationUrl: jest.fn(
      (token: string) => `https://discogs.com/oauth?oauth_token=${token}`,
    ),
  },
}));

type RouteModule = typeof import("src/app/api/auth/discogs/route");
type AuthRequestModule = typeof import("src/lib/auth-request");
type UserServerModule = typeof import("src/lib/user.server");
type DiscogsOAuthModule = typeof import("src/services/discogs-oauth.service");

let Get: RouteModule["GET"];
let mockGetVerifiedUserFromStoredTokens: jest.MockedFunction<
  AuthRequestModule["getVerifiedUserFromStoredTokens"]
>;
let mockRecordDiscogsLogin: jest.MockedFunction<
  UserServerModule["recordDiscogsLogin"]
>;
let mockGetRequestToken: jest.MockedFunction<
  DiscogsOAuthModule["discogsOAuthService"]["getRequestToken"]
>;

const identity = verifiedDiscogsUserFactory.build({
  userId: 99,
  username: "oauth-user",
});

const createRequest = (search = "", cookies: Record<string, string> = {}) =>
  new NextRequest(`http://localhost/api/auth/discogs${search}`, {
    headers: {
      cookie: Object.entries(cookies)
        .map(([key, value]) => `${key}=${value}`)
        .join("; "),
    },
  });

beforeAll(async () => {
  const [routeModule, authRequest, userServer, discogsOAuth] =
    await Promise.all([
      import("src/app/api/auth/discogs/route"),
      import("src/lib/auth-request"),
      import("src/lib/user.server"),
      import("src/services/discogs-oauth.service"),
    ]);

  Get = routeModule.GET;
  mockGetVerifiedUserFromStoredTokens = jest.mocked(
    authRequest.getVerifiedUserFromStoredTokens,
  );
  mockRecordDiscogsLogin = jest.mocked(userServer.recordDiscogsLogin);
  mockGetRequestToken = jest.mocked(
    discogsOAuth.discogsOAuthService.getRequestToken,
  );
});

describe("GET /api/auth/discogs", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockRecordDiscogsLogin.mockResolvedValue({
      discogsUserId: identity.userId,
    });
  });

  it("redirects to collection when stored access tokens are already valid", async () => {
    mockGetVerifiedUserFromStoredTokens.mockResolvedValue({
      user: identity,
    });

    const response = await Get(
      createRequest("", {
        discogs_access_token: "access-token",
        discogs_access_token_secret: "access-secret",
      }),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain(
      "/collection?auth=success",
    );
    expect(mockGetRequestToken).not.toHaveBeenCalled();
  });

  it("starts OAuth when access tokens are missing", async () => {
    mockGetRequestToken.mockResolvedValue({
      oauth_token: "request-token-abcdefghij",
      oauth_token_secret: "request-secret",
    });

    const response = await Get(createRequest());

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain(
      "oauth_token=request-token-abcdefghij",
    );
    expect(response.cookies.get("oauth_token")?.value).toBe(
      "request-token-abcdefghij",
    );
  });

  it("stores oauth_return_to when starting OAuth with returnTo", async () => {
    mockGetRequestToken.mockResolvedValue({
      oauth_token: "request-token-abcdefghij",
      oauth_token_secret: "request-secret",
    });

    const response = await Get(createRequest("?returnTo=%2Fcontact"));

    expect(response.cookies.get("oauth_return_to")?.value).toBe("/contact");
  });

  it("redirects to returnTo after token reuse when returnTo is provided", async () => {
    mockGetVerifiedUserFromStoredTokens.mockResolvedValue({
      user: identity,
    });

    const response = await Get(
      createRequest("?returnTo=%2Fcontact", {
        discogs_access_token: "access-token",
        discogs_access_token_secret: "access-secret",
      }),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/contact?auth=success");
  });
});
