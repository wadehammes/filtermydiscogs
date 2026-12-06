import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";

jest.mock("src/lib/auth-route-guards", () => ({
  enforceAuthRouteIpRateLimit: jest.fn(() => null),
}));

jest.mock("src/lib/api-helpers", () => ({
  logSanitizedApiRouteFailure: jest.fn(),
}));

jest.mock("src/lib/auth-request", () => ({
  primeVerifiedIdentityCache: jest.fn(),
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
    getAccessToken: jest.fn(),
    getIdentity: jest.fn(),
  },
}));

type RouteModule = typeof import("src/app/api/auth/callback/route");
type DiscogsOAuthModule = typeof import("src/services/discogs-oauth.service");

let Get: RouteModule["GET"];
let mockGetAccessToken: jest.MockedFunction<
  DiscogsOAuthModule["discogsOAuthService"]["getAccessToken"]
>;

const VALID_TOKEN = "abcdefghijklmnopqrst";
const VALID_VERIFIER = "1234567890";

const createRequest = (search: string, cookies: Record<string, string> = {}) =>
  new NextRequest(`http://localhost/api/auth/callback${search}`, {
    headers: {
      cookie: Object.entries(cookies)
        .map(([key, value]) => `${key}=${value}`)
        .join("; "),
    },
  });

beforeAll(async () => {
  const [routeModule, discogsOAuth] = await Promise.all([
    import("src/app/api/auth/callback/route"),
    import("src/services/discogs-oauth.service"),
  ]);

  Get = routeModule.GET;
  mockGetAccessToken = jest.mocked(
    discogsOAuth.discogsOAuthService.getAccessToken,
  );
});

describe("GET /api/auth/callback", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
  });

  it("redirects with an error when callback query params are missing", async () => {
    const response = await Get(createRequest(""));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain(
      "error=oauth_callback_invalid",
    );
    expect(mockGetAccessToken).not.toHaveBeenCalled();
  });

  it("redirects with an error when oauth_token does not match the stored cookie", async () => {
    const response = await Get(
      createRequest(
        `?oauth_token=${VALID_TOKEN}&oauth_verifier=${VALID_VERIFIER}`,
        { oauth_token: "different-token-value", oauth_token_secret: "secret" },
      ),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain(
      "error=oauth_callback_invalid",
    );
    expect(mockGetAccessToken).not.toHaveBeenCalled();
  });
});
