import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest } from "next/server";

jest.mock("src/lib/ip-rate-limit", () => ({
  getIpRateLimitResponse: jest.fn(() => null),
  PUBLIC_PLAYLIST_ENGAGEMENT_RATE_LIMIT_CONFIG: {},
}));

jest.mock("src/lib/auth-request", () => ({
  getOptionalVerifiedUserFromRequest: jest.fn(),
}));

jest.mock("src/lib/playlist-engagement.server", () => ({
  recordPublicPlaylistPlay: jest.fn(),
}));

type RouteModule =
  typeof import("src/app/api/playlists/public/[id]/play/route");
type AuthModule = typeof import("src/lib/auth-request");
type EngagementModule = typeof import("src/lib/playlist-engagement.server");

const PUBLIC_PLAYLIST_ID = "11111111-2222-3333-4444-555555555555";

let Post: RouteModule["POST"];
let mockGetOptionalVerifiedUser: jest.MockedFunction<
  AuthModule["getOptionalVerifiedUserFromRequest"]
>;
let mockRecordPublicPlaylistPlay: jest.MockedFunction<
  EngagementModule["recordPublicPlaylistPlay"]
>;

beforeAll(async () => {
  const [routeModule, authModule, engagementModule] = await Promise.all([
    import("src/app/api/playlists/public/[id]/play/route"),
    import("src/lib/auth-request"),
    import("src/lib/playlist-engagement.server"),
  ]);

  Post = routeModule.POST;
  mockGetOptionalVerifiedUser = jest.mocked(
    authModule.getOptionalVerifiedUserFromRequest,
  );
  mockRecordPublicPlaylistPlay = jest.mocked(
    engagementModule.recordPublicPlaylistPlay,
  );
});

describe("POST /api/playlists/public/[id]/play", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetOptionalVerifiedUser.mockResolvedValue(null);
  });

  it("returns 400 for an invalid playlist id", async () => {
    const response = await Post(new NextRequest("http://localhost/api"), {
      params: Promise.resolve({ id: "not-a-uuid" }),
    });

    expect(response.status).toBe(400);
  });

  it("records a public playlist play", async () => {
    mockRecordPublicPlaylistPlay.mockResolvedValue({
      publicViewCount: 2,
      publicPlayCount: 5,
    });

    const response = await Post(
      new NextRequest("http://localhost/api", { method: "POST" }),
      { params: Promise.resolve({ id: PUBLIC_PLAYLIST_ID }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      ok: true,
      shareStats: { publicViewCount: 2, publicPlayCount: 5 },
    });
    expect(mockRecordPublicPlaylistPlay).toHaveBeenCalledWith(
      PUBLIC_PLAYLIST_ID,
      undefined,
    );
  });

  it("returns 404 when the playlist is missing or private", async () => {
    mockRecordPublicPlaylistPlay.mockResolvedValue(null);

    const response = await Post(
      new NextRequest("http://localhost/api", { method: "POST" }),
      { params: Promise.resolve({ id: PUBLIC_PLAYLIST_ID }) },
    );

    expect(response.status).toBe(404);
  });
});
