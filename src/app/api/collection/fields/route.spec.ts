import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { authenticatedDiscogsSessionFactory } from "src/tests/factories/AuthenticatedDiscogsSession.factory";
import { discogsCollectionFieldsResponseFactory } from "src/tests/factories/DiscogsCollectionFieldsResponse.factory";

jest.mock("src/lib/auth-request", () => ({
  requireReadOnlyDiscogsUser: jest.fn(),
}));

jest.mock("src/services/discogs-oauth.service", () => ({
  discogsOAuthService: {
    getCollectionFields: jest.fn(),
  },
}));

type RouteModule = typeof import("src/app/api/collection/fields/route");
type AuthRequestModule = typeof import("src/lib/auth-request");
type DiscogsOAuthModule = typeof import("src/services/discogs-oauth.service");

let Get: RouteModule["GET"];
let mockRequireReadOnlyDiscogsUser: jest.MockedFunction<
  AuthRequestModule["requireReadOnlyDiscogsUser"]
>;
let mockGetCollectionFields: jest.MockedFunction<
  DiscogsOAuthModule["discogsOAuthService"]["getCollectionFields"]
>;

const USERNAME = "crate-digger";

const createRequest = (username?: string) => {
  const params = username ? `?username=${username}` : "";

  return new NextRequest(`http://localhost/api/collection/fields${params}`);
};

const authenticatedSession = authenticatedDiscogsSessionFactory.forUser({
  userId: 42,
  username: USERNAME,
});

const fieldsResponse = discogsCollectionFieldsResponseFactory.forReleaseNotes();

beforeAll(async () => {
  const [routeModule, authRequest, discogsOAuth] = await Promise.all([
    import("src/app/api/collection/fields/route"),
    import("src/lib/auth-request"),
    import("src/services/discogs-oauth.service"),
  ]);

  Get = routeModule.GET;
  mockRequireReadOnlyDiscogsUser = jest.mocked(
    authRequest.requireReadOnlyDiscogsUser,
  );
  mockGetCollectionFields = jest.mocked(
    discogsOAuth.discogsOAuthService.getCollectionFields,
  );
});

describe("GET /api/collection/fields", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
  });

  it("returns collection fields for an authenticated user", async () => {
    mockRequireReadOnlyDiscogsUser.mockResolvedValue(authenticatedSession);
    mockGetCollectionFields.mockResolvedValue(fieldsResponse);

    const response = await Get(createRequest(USERNAME));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(fieldsResponse);
    expect(mockGetCollectionFields).toHaveBeenCalledWith(
      USERNAME,
      "access-token",
      "access-token-secret",
    );
    expect(response.headers.get("Cache-Control")).toContain("private");
  });

  it("returns 400 when username is missing", async () => {
    const response = await Get(createRequest());

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Username is required",
    });
  });

  it("returns 400 when username format is invalid", async () => {
    const response = await Get(createRequest("bad username!"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Invalid username format",
    });
  });
});
