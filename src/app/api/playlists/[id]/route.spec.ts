import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

jest.mock("src/lib/playlist.server", () => ({
  deletePlaylist: jest.fn(),
  getPlaylistDetail: jest.fn(),
  updatePlaylistFields: jest.fn(),
}));

jest.mock("src/lib/api-helpers");

jest.mock("src/lib/public-share-cache.server", () => ({
  revalidatePublicShareSeo: jest.fn(),
}));

type RouteModule = typeof import("src/app/api/playlists/[id]/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type PlaylistServerModule = typeof import("src/lib/playlist.server");
type PublicShareCacheModule =
  typeof import("src/lib/public-share-cache.server");

let Get: RouteModule["GET"];
let Patch: RouteModule["PATCH"];
let Delete: RouteModule["DELETE"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockGetPlaylistDetail: jest.MockedFunction<
  PlaylistServerModule["getPlaylistDetail"]
>;
let mockUpdatePlaylistFields: jest.MockedFunction<
  PlaylistServerModule["updatePlaylistFields"]
>;
let mockDeletePlaylist: jest.MockedFunction<
  PlaylistServerModule["deletePlaylist"]
>;
let mockRevalidatePublicShareSeo: jest.MockedFunction<
  PublicShareCacheModule["revalidatePublicShareSeo"]
>;

const playlistId = "11111111-2222-3333-4444-555555555555";
const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: 42,
  username: "crate-digger",
});

beforeAll(async () => {
  const [routeModule, apiHelpers, playlistServer, publicShareCache] =
    await Promise.all([
      import("src/app/api/playlists/[id]/route"),
      import("src/lib/api-helpers"),
      import("src/lib/playlist.server"),
      import("src/lib/public-share-cache.server"),
    ]);

  Get = routeModule.GET;
  Patch = routeModule.PATCH;
  Delete = routeModule.DELETE;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockGetPlaylistDetail = jest.mocked(playlistServer.getPlaylistDetail);
  mockUpdatePlaylistFields = jest.mocked(playlistServer.updatePlaylistFields);
  mockDeletePlaylist = jest.mocked(playlistServer.deletePlaylist);
  mockRevalidatePublicShareSeo = jest.mocked(
    publicShareCache.revalidatePublicShareSeo,
  );
});

describe("/api/playlists/[id]", () => {
  const params = Promise.resolve({ id: playlistId });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
  });

  it("GET returns playlist detail for the verified user", async () => {
    const playlist = playlistDetailFactory.build({ id: playlistId });
    mockGetPlaylistDetail.mockResolvedValue(playlist);

    const response = await Get(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`),
      { params },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ playlist });
    expect(mockGetPlaylistDetail).toHaveBeenCalledWith(42, playlistId);
  });

  it("GET returns 404 when the playlist is missing", async () => {
    mockGetPlaylistDetail.mockResolvedValue(null);

    const response = await Get(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`),
      { params },
    );

    expect(response.status).toBe(404);
  });

  it("PATCH updates playlist fields and revalidates public share metadata", async () => {
    const updatedDetail = playlistDetailFactory.build({
      id: playlistId,
      private: false,
    });
    mockUpdatePlaylistFields.mockResolvedValue(true);
    mockGetPlaylistDetail.mockResolvedValue(updatedDetail);

    const response = await Patch(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ private: false }),
      }),
      { params },
    );

    expect(response.status).toBe(200);
    expect(mockUpdatePlaylistFields).toHaveBeenCalledWith(42, playlistId, {
      private: false,
      username: "crate-digger",
    });
    expect(mockRevalidatePublicShareSeo).toHaveBeenCalledWith({
      kind: "playlist",
      id: playlistId,
    });
  });

  it("DELETE removes the playlist", async () => {
    mockDeletePlaylist.mockResolvedValue(true);

    const response = await Delete(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "DELETE",
      }),
      { params },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(mockDeletePlaylist).toHaveBeenCalledWith(42, playlistId);
  });

  it("DELETE returns 404 when the playlist is missing", async () => {
    mockDeletePlaylist.mockResolvedValue(false);

    const response = await Delete(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "DELETE",
      }),
      { params },
    );

    expect(response.status).toBe(404);
  });
});
