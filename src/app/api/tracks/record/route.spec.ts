import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { userTrackRecordBodyFactory } from "src/tests/factories/UserTrackRecordBody.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

jest.mock("src/lib/db", () => ({
  prisma: {
    userTrack: {
      upsert: jest.fn(),
    },
  },
}));

jest.mock("src/lib/user-track.server", () => ({
  recordUserTrackEvent: jest.fn(),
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

type RouteModule = typeof import("src/app/api/tracks/record/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type UserTrackServerModule = typeof import("src/lib/user-track.server");

let Post: RouteModule["POST"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockRecordUserTrackEvent: jest.MockedFunction<
  UserTrackServerModule["recordUserTrackEvent"]
>;
let mockCreateErrorResponse: jest.MockedFunction<
  ApiHelpersModule["createErrorResponse"]
>;

const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: 42,
});

beforeAll(async () => {
  const [routeModule, apiHelpers, userTrackServer] = await Promise.all([
    import("src/app/api/tracks/record/route"),
    import("src/lib/api-helpers"),
    import("src/lib/user-track.server"),
  ]);

  Post = routeModule.POST;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockRecordUserTrackEvent = jest.mocked(userTrackServer.recordUserTrackEvent);
  mockCreateErrorResponse = jest.mocked(apiHelpers.createErrorResponse);
});

describe("/api/tracks/record", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockRecordUserTrackEvent.mockResolvedValue(undefined);
  });

  it("records a play event for the verified user", async () => {
    const body = userTrackRecordBodyFactory.play();
    const request = new NextRequest("http://localhost/api/tracks/record", {
      method: "POST",
      body: JSON.stringify(body),
    });

    const response = await Post(request);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ ok: true });
    expect(mockGetVerifiedUser).toHaveBeenCalledWith(
      expect.any(NextRequest),
      true,
    );
    expect(mockRecordUserTrackEvent).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      body,
    );
  });

  it("records a listen event for the verified user", async () => {
    const body = userTrackRecordBodyFactory.listen();
    const response = await Post(
      new NextRequest("http://localhost/api/tracks/record", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(response.status).toBe(200);
    expect(mockRecordUserTrackEvent).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      body,
    );
  });

  it("returns 400 for invalid body", async () => {
    const request = new NextRequest("http://localhost/api/tracks/record", {
      method: "POST",
      body: JSON.stringify({ event: "play" }),
    });

    const response = await Post(request);

    expect(response.status).toBe(400);
    expect(mockRecordUserTrackEvent).not.toHaveBeenCalled();
  });

  it("returns auth error when verification fails", async () => {
    const authError = NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 },
    );
    mockGetVerifiedUser.mockResolvedValue({ error: authError });

    const response = await Post(
      new NextRequest("http://localhost/api/tracks/record", {
        method: "POST",
        body: JSON.stringify(userTrackRecordBodyFactory.play()),
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(response.status).toBe(401);
    expect(mockRecordUserTrackEvent).not.toHaveBeenCalled();
  });

  it("maps recordUserTrackEvent failures through createErrorResponse", async () => {
    const failure = new Error("record failed");
    mockRecordUserTrackEvent.mockRejectedValue(failure);

    const response = await Post(
      new NextRequest("http://localhost/api/tracks/record", {
        method: "POST",
        body: JSON.stringify(userTrackRecordBodyFactory.play()),
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure, {
      route: "/api/tracks/record",
    });
    expect(response.status).toBe(500);
  });
});
