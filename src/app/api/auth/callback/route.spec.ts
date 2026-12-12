import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { OAUTH_RETURN_TO_COOKIE } from "src/lib/oauthReturnTo.server";
import { discogsIdentityFactory } from "src/tests/factories/DiscogsIdentity.factory";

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

type UserServerModule = typeof import("src/lib/user.server");

let Get: RouteModule["GET"];
let mockGetAccessToken: jest.MockedFunction<
  DiscogsOAuthModule["discogsOAuthService"]["getAccessToken"]
>;
let mockGetIdentity: jest.MockedFunction<
  DiscogsOAuthModule["discogsOAuthService"]["getIdentity"]
>;
let mockRecordDiscogsLogin: jest.MockedFunction<
  UserServerModule["recordDiscogsLogin"]
>;

const identity = discogsIdentityFactory.forUser({
  id: 42,
  username: "callback-oauth-user",
});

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
  const [routeModule, discogsOAuth, userServer] = await Promise.all([
    import("src/app/api/auth/callback/route"),
    import("src/services/discogs-oauth.service"),
    import("src/lib/user.server"),
  ]);

  Get = routeModule.GET;
  mockGetAccessToken = jest.mocked(
    discogsOAuth.discogsOAuthService.getAccessToken,
  );
  mockGetIdentity = jest.mocked(discogsOAuth.discogsOAuthService.getIdentity);
  mockRecordDiscogsLogin = jest.mocked(userServer.recordDiscogsLogin);
});

describe("GET /api/auth/callback", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetAccessToken.mockResolvedValue({
      oauth_token: "access-token-abcdefghijklmnopqrst",
      oauth_token_secret: "access-secret-abcdefghijklmnop",
    });
    mockGetIdentity.mockResolvedValue(identity);
    mockRecordDiscogsLogin.mockResolvedValue({
      discogsUserId: identity.id,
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

  it("when oauth_return_to is stored, redirects to that path after a successful callback", async () => {
    const response = await Get(
      createRequest(
        `?oauth_token=${VALID_TOKEN}&oauth_verifier=${VALID_VERIFIER}`,
        {
          oauth_token: VALID_TOKEN,
          oauth_token_secret: "stored-request-secret",
          [OAUTH_RETURN_TO_COOKIE]: "/contact",
        },
      ),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/contact?auth=success");
    expect(response.cookies.get(OAUTH_RETURN_TO_COOKIE)?.value).toBe("");
    expect(mockGetAccessToken).toHaveBeenCalled();
    expect(mockGetIdentity).toHaveBeenCalled();
  });

  it("when oauth_return_to is missing, redirects to collection after a successful callback", async () => {
    const response = await Get(
      createRequest(
        `?oauth_token=${VALID_TOKEN}&oauth_verifier=${VALID_VERIFIER}`,
        {
          oauth_token: VALID_TOKEN,
          oauth_token_secret: "stored-request-secret",
        },
      ),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain(
      "/collection?auth=success",
    );
  });
});
