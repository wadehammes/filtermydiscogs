import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { addPlaylistTrackBodyFactory } from "src/tests/factories/AddPlaylistTrackBody.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";
import { suppressConsoleError } from "src/tests/utils/suppressConsoleError";

jest.mock("src/lib/playlist.server", () => ({
  addTrackToPlaylist: jest.fn(),
  removeTrackFromPlaylist: jest.fn(),
  reorderPlaylistTracks: jest.fn(),
}));

jest.mock("src/lib/api-helpers");

jest.mock("src/lib/public-share-cache.server", () => ({
  revalidatePublicPlaylistShareWhenPublic: jest.fn(),
}));

type RouteModule = typeof import("src/app/api/playlists/[id]/tracks/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type PlaylistServerModule = typeof import("src/lib/playlist.server");
type PublicShareCacheModule =
  typeof import("src/lib/public-share-cache.server");

const playlistId = "11111111-2222-3333-4444-555555555555";
const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: 42,
});

let Post: RouteModule["POST"];
let Put: RouteModule["PUT"];
let Delete: RouteModule["DELETE"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockCreateErrorResponse: jest.MockedFunction<
  ApiHelpersModule["createErrorResponse"]
>;
let mockAddTrackToPlaylist: jest.MockedFunction<
  PlaylistServerModule["addTrackToPlaylist"]
>;
let mockRemoveTrackFromPlaylist: jest.MockedFunction<
  PlaylistServerModule["removeTrackFromPlaylist"]
>;
let mockReorderPlaylistTracks: jest.MockedFunction<
  PlaylistServerModule["reorderPlaylistTracks"]
>;
let mockRevalidatePublicPlaylistShareWhenPublic: jest.MockedFunction<
  PublicShareCacheModule["revalidatePublicPlaylistShareWhenPublic"]
>;

const routeParams = Promise.resolve({ id: playlistId });

const jsonRequest = (method: string, body?: unknown) => {
  const url = `http://localhost/api/playlists/${playlistId}/tracks`;
  if (body === undefined) {
    return new NextRequest(url, {
      method,
      headers: { "Content-Type": "application/json" },
    });
  }
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
};

beforeAll(async () => {
  const [routeModule, apiHelpers, playlistServer, publicShareCache] =
    await Promise.all([
      import("src/app/api/playlists/[id]/tracks/route"),
      import("src/lib/api-helpers"),
      import("src/lib/playlist.server"),
      import("src/lib/public-share-cache.server"),
    ]);

  Post = routeModule.POST;
  Put = routeModule.PUT;
  Delete = routeModule.DELETE;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockCreateErrorResponse = jest.mocked(apiHelpers.createErrorResponse);
  mockAddTrackToPlaylist = jest.mocked(playlistServer.addTrackToPlaylist);
  mockRemoveTrackFromPlaylist = jest.mocked(
    playlistServer.removeTrackFromPlaylist,
  );
  mockReorderPlaylistTracks = jest.mocked(playlistServer.reorderPlaylistTracks);
  mockRevalidatePublicPlaylistShareWhenPublic = jest.mocked(
    publicShareCache.revalidatePublicPlaylistShareWhenPublic,
  );
});

describe("/api/playlists/[id]/tracks POST", () => {
  const trackBody = addPlaylistTrackBodyFactory.opening();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockAddTrackToPlaylist.mockResolvedValue({
      created: true,
      sort_order: 2000,
    });
    mockRevalidatePublicPlaylistShareWhenPublic.mockResolvedValue(undefined);
  });

  it("adds a track and revalidates the public share", async () => {
    const response = await Post(jsonRequest("POST", trackBody), {
      params: routeParams,
    });

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ sort_order: 2000 });
    expect(mockGetVerifiedUser).toHaveBeenCalledWith(
      expect.any(NextRequest),
      true,
    );
    expect(mockAddTrackToPlaylist).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      playlistId,
      trackBody,
    );
    expect(mockRevalidatePublicPlaylistShareWhenPublic).toHaveBeenCalledWith(
      playlistId,
    );
  });

  it("returns auth error when user is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Post(jsonRequest("POST", trackBody), {
      params: routeParams,
    });

    expect(response.status).toBe(401);
    expect(mockAddTrackToPlaylist).not.toHaveBeenCalled();
  });

  it("returns 400 when the body fails validation", async () => {
    const response = await Post(jsonRequest("POST", {}), {
      params: routeParams,
    });

    expect(response.status).toBe(400);
    expect(mockAddTrackToPlaylist).not.toHaveBeenCalled();
  });

  it("returns 404 when the playlist is missing", async () => {
    mockAddTrackToPlaylist.mockResolvedValue({
      created: false,
      reason: "playlist_not_found",
    });

    const response = await Post(jsonRequest("POST", trackBody), {
      params: routeParams,
    });

    expect(response.status).toBe(404);
    expect(mockRevalidatePublicPlaylistShareWhenPublic).not.toHaveBeenCalled();
  });

  it("returns 409 when the track is already in the playlist", async () => {
    mockAddTrackToPlaylist.mockResolvedValue({
      created: false,
      reason: "duplicate",
    });

    const response = await Post(jsonRequest("POST", trackBody), {
      params: routeParams,
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Track is already in this playlist",
    });
    expect(mockRevalidatePublicPlaylistShareWhenPublic).not.toHaveBeenCalled();
  });

  it("maps unexpected failures through createErrorResponse", async () => {
    const consoleSpy = suppressConsoleError();
    const failure = new Error("add failed");
    mockAddTrackToPlaylist.mockRejectedValue(failure);

    const response = await Post(jsonRequest("POST", trackBody), {
      params: routeParams,
    });

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure, {
      route: "/api/playlists/[id]/tracks",
    });
    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
  });
});

describe("/api/playlists/[id]/tracks PUT", () => {
  const trackKeys = ["9001:A1", "9002:B1"];

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockReorderPlaylistTracks.mockResolvedValue(true);
    mockRevalidatePublicPlaylistShareWhenPublic.mockResolvedValue(undefined);
  });

  it("reorders tracks and revalidates the public share", async () => {
    const response = await Put(jsonRequest("PUT", { track_keys: trackKeys }), {
      params: routeParams,
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(mockReorderPlaylistTracks).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      playlistId,
      trackKeys,
    );
    expect(mockRevalidatePublicPlaylistShareWhenPublic).toHaveBeenCalledWith(
      playlistId,
    );
  });

  it("returns auth error when user is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Put(jsonRequest("PUT", { track_keys: trackKeys }), {
      params: routeParams,
    });

    expect(response.status).toBe(401);
    expect(mockReorderPlaylistTracks).not.toHaveBeenCalled();
  });

  it("returns 400 when track_keys is empty", async () => {
    const response = await Put(jsonRequest("PUT", { track_keys: [] }), {
      params: routeParams,
    });

    expect(response.status).toBe(400);
    expect(mockReorderPlaylistTracks).not.toHaveBeenCalled();
  });

  it("returns 400 when reorder fails validation server-side", async () => {
    mockReorderPlaylistTracks.mockResolvedValue(false);

    const response = await Put(jsonRequest("PUT", { track_keys: trackKeys }), {
      params: routeParams,
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Playlist not found or track list invalid",
    });
    expect(mockRevalidatePublicPlaylistShareWhenPublic).not.toHaveBeenCalled();
  });

  it("maps unexpected failures through createErrorResponse", async () => {
    const consoleSpy = suppressConsoleError();
    const failure = new Error("reorder failed");
    mockReorderPlaylistTracks.mockRejectedValue(failure);

    const response = await Put(jsonRequest("PUT", { track_keys: trackKeys }), {
      params: routeParams,
    });

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure, {
      route: "/api/playlists/[id]/tracks",
    });
    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
  });
});

describe("/api/playlists/[id]/tracks DELETE", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockRemoveTrackFromPlaylist.mockResolvedValue(true);
    mockRevalidatePublicPlaylistShareWhenPublic.mockResolvedValue(undefined);
  });

  it("revalidates the public share when a track is removed", async () => {
    const response = await Delete(
      jsonRequest("DELETE", { track_key: "inst-1:A1" }),
      { params: routeParams },
    );

    expect(response.status).toBe(200);
    expect(mockRemoveTrackFromPlaylist).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      playlistId,
      "inst-1:A1",
    );
    expect(mockRevalidatePublicPlaylistShareWhenPublic).toHaveBeenCalledWith(
      playlistId,
    );
  });

  it("returns auth error when user is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Delete(
      jsonRequest("DELETE", { track_key: "inst-1:A1" }),
      { params: routeParams },
    );

    expect(response.status).toBe(401);
    expect(mockRemoveTrackFromPlaylist).not.toHaveBeenCalled();
  });

  it("returns 400 when track_key is missing", async () => {
    const response = await Delete(jsonRequest("DELETE", {}), {
      params: routeParams,
    });

    expect(response.status).toBe(400);
    expect(mockRemoveTrackFromPlaylist).not.toHaveBeenCalled();
  });

  it("does not revalidate when the track was not found", async () => {
    mockRemoveTrackFromPlaylist.mockResolvedValue(false);

    const response = await Delete(
      jsonRequest("DELETE", { track_key: "missing:A1" }),
      { params: routeParams },
    );

    expect(response.status).toBe(404);
    expect(mockRevalidatePublicPlaylistShareWhenPublic).not.toHaveBeenCalled();
  });

  it("maps unexpected failures through createErrorResponse", async () => {
    const consoleSpy = suppressConsoleError();
    const failure = new Error("remove failed");
    mockRemoveTrackFromPlaylist.mockRejectedValue(failure);

    const response = await Delete(
      jsonRequest("DELETE", { track_key: "inst-1:A1" }),
      { params: routeParams },
    );

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure, {
      route: "/api/playlists/[id]/tracks",
    });
    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
  });
});
