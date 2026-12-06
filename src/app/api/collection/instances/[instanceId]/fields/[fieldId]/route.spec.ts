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

jest.mock("src/lib/auth-request", () => ({
  requireAuthenticatedDiscogsUser: jest.fn(),
}));

jest.mock("src/services/discogs-oauth.service", () => ({
  discogsOAuthService: {
    updateCollectionInstanceField: jest.fn(),
  },
}));

type RouteModule =
  typeof import("src/app/api/collection/instances/[instanceId]/fields/[fieldId]/route");
type AuthRequestModule = typeof import("src/lib/auth-request");
type DiscogsOAuthModule = typeof import("src/services/discogs-oauth.service");

let Post: RouteModule["POST"];
let mockRequireAuthenticatedDiscogsUser: jest.MockedFunction<
  AuthRequestModule["requireAuthenticatedDiscogsUser"]
>;
let mockUpdateCollectionInstanceField: jest.MockedFunction<
  DiscogsOAuthModule["discogsOAuthService"]["updateCollectionInstanceField"]
>;

const USERNAME = "crate-digger";
const INSTANCE_ID = "12345";
const FIELD_ID = "3";
const RELEASE_ID = 249504;

const authenticatedSession = authenticatedDiscogsSessionFactory.forUser({
  userId: 42,
  username: USERNAME,
});

const createRequest = (
  body: unknown,
  instanceId = INSTANCE_ID,
  fieldId = FIELD_ID,
) =>
  new NextRequest(
    `http://localhost/api/collection/instances/${instanceId}/fields/${fieldId}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );

beforeAll(async () => {
  const [routeModule, authRequest, discogsOAuth] = await Promise.all([
    import(
      "src/app/api/collection/instances/[instanceId]/fields/[fieldId]/route"
    ),
    import("src/lib/auth-request"),
    import("src/services/discogs-oauth.service"),
  ]);

  Post = routeModule.POST;
  mockRequireAuthenticatedDiscogsUser = jest.mocked(
    authRequest.requireAuthenticatedDiscogsUser,
  );
  mockUpdateCollectionInstanceField = jest.mocked(
    discogsOAuth.discogsOAuthService.updateCollectionInstanceField,
  );
});

describe("POST /api/collection/instances/[instanceId]/fields/[fieldId]", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
  });

  it("updates a collection instance field for an authenticated user", async () => {
    mockRequireAuthenticatedDiscogsUser.mockResolvedValue(authenticatedSession);
    mockUpdateCollectionInstanceField.mockResolvedValue(undefined);

    const response = await Post(
      createRequest({
        username: USERNAME,
        releaseId: RELEASE_ID,
        folderId: 0,
        value: "minty",
      }),
      {
        params: Promise.resolve({ instanceId: INSTANCE_ID, fieldId: FIELD_ID }),
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(mockUpdateCollectionInstanceField).toHaveBeenCalledWith({
      username: USERNAME,
      folderId: 0,
      releaseId: RELEASE_ID,
      instanceId: 12_345,
      fieldId: 3,
      value: "minty",
      oauthToken: authenticatedSession.accessToken,
      oauthTokenSecret: authenticatedSession.accessTokenSecret,
    });
  });

  it("rejects invalid instance id format", async () => {
    const response = await Post(
      createRequest(
        {
          username: USERNAME,
          releaseId: RELEASE_ID,
          value: "note",
        },
        "abc",
        FIELD_ID,
      ),
      { params: Promise.resolve({ instanceId: "abc", fieldId: FIELD_ID }) },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Invalid instance ID format",
    });
  });

  it("rejects invalid field id format", async () => {
    const response = await Post(
      createRequest(
        {
          username: USERNAME,
          releaseId: RELEASE_ID,
          value: "note",
        },
        INSTANCE_ID,
        "x",
      ),
      { params: Promise.resolve({ instanceId: INSTANCE_ID, fieldId: "x" }) },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Invalid field ID format",
    });
  });
});
