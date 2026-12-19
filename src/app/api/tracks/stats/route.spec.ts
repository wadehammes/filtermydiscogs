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

jest.mock("src/lib/user-track.server", () => ({
  fetchUserTrackStats: jest.fn(),
}));

jest.mock("src/lib/api-helpers", () => ({
  createErrorResponse: jest.fn((error: unknown) =>
    NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    ),
  ),
  getVerifiedUserFromRequestWithRateLimit: jest.fn(),
}));

type RouteModule = typeof import("src/app/api/tracks/stats/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type UserTrackServerModule = typeof import("src/lib/user-track.server");

let Get: RouteModule["GET"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockFetchUserTrackStats: jest.MockedFunction<
  UserTrackServerModule["fetchUserTrackStats"]
>;
let mockCreateErrorResponse: jest.MockedFunction<
  ApiHelpersModule["createErrorResponse"]
>;

const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: 42,
});

beforeAll(async () => {
  const [routeModule, apiHelpers, userTrackServer] = await Promise.all([
    import("src/app/api/tracks/stats/route"),
    import("src/lib/api-helpers"),
    import("src/lib/user-track.server"),
  ]);

  Get = routeModule.GET;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockFetchUserTrackStats = jest.mocked(userTrackServer.fetchUserTrackStats);
  mockCreateErrorResponse = jest.mocked(apiHelpers.createErrorResponse);
});

describe("/api/tracks/stats", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockFetchUserTrackStats.mockResolvedValue({
      "1:A": {
        play_count: 2,
        listen_count: 1,
        youtube_id: null,
        youtube_id_user_set: false,
      },
      "1:B": {
        play_count: 0,
        listen_count: 0,
        youtube_id: null,
        youtube_id_user_set: false,
      },
    });
  });

  it("returns stats for requested track keys", async () => {
    const request = new NextRequest(
      "http://localhost/api/tracks/stats?keys=1%3AA,1%3AB",
    );

    const response = await Get(request);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(mockFetchUserTrackStats).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      ["1:A", "1:B"],
    );
    expect(json.stats).toEqual({
      "1:A": {
        play_count: 2,
        listen_count: 1,
        youtube_id: null,
        youtube_id_user_set: false,
      },
      "1:B": {
        play_count: 0,
        listen_count: 0,
        youtube_id: null,
        youtube_id_user_set: false,
      },
    });
  });

  it("returns auth error when verification fails", async () => {
    const authError = NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 },
    );
    mockGetVerifiedUser.mockResolvedValue({ error: authError });

    const response = await Get(
      new NextRequest("http://localhost/api/tracks/stats?keys=1%3AA"),
    );

    expect(response.status).toBe(401);
    expect(mockFetchUserTrackStats).not.toHaveBeenCalled();
  });

  it("returns 400 when keys query is missing", async () => {
    const response = await Get(
      new NextRequest("http://localhost/api/tracks/stats"),
    );

    expect(response.status).toBe(400);
    expect(mockFetchUserTrackStats).not.toHaveBeenCalled();
  });

  it("returns 400 when keys query exceeds the batch limit", async () => {
    const keys = Array.from(
      { length: 101 },
      (_, index) => `id-${index}:A`,
    ).join(",");
    const response = await Get(
      new NextRequest(
        `http://localhost/api/tracks/stats?keys=${encodeURIComponent(keys)}`,
      ),
    );

    expect(response.status).toBe(400);
    expect(mockFetchUserTrackStats).not.toHaveBeenCalled();
  });

  it("maps fetchUserTrackStats failures through createErrorResponse", async () => {
    const failure = new Error("stats failed");
    mockFetchUserTrackStats.mockRejectedValue(failure);

    const response = await Get(
      new NextRequest("http://localhost/api/tracks/stats?keys=1%3AA"),
    );

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure, {
      route: "/api/tracks/stats",
    });
    expect(response.status).toBe(500);
  });
});
