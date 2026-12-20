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
import { createDbModuleMock } from "src/tests/mocks/mockDb";
import { suppressConsoleError } from "src/tests/utils/suppressConsoleError";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/support-project-toast.server", () => ({
  ...jest.requireActual<typeof import("src/lib/support-project-toast.server")>(
    "src/lib/support-project-toast.server",
  ),
  maybeQueueSupportToastAfterFirstPublicShare: jest.fn(),
}));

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
let mockCreateErrorResponse: jest.MockedFunction<
  ApiHelpersModule["createErrorResponse"]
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
  mockCreateErrorResponse = jest.mocked(apiHelpers.createErrorResponse);
});

describe("/api/playlists/[id]", () => {
  const params = Promise.resolve({ id: playlistId });

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    dbMock.orm.Playlists.first.mockResolvedValue({ private: true });
    const supportToastServer = await import(
      "src/lib/support-project-toast.server"
    );
    jest
      .mocked(supportToastServer.maybeQueueSupportToastAfterFirstPublicShare)
      .mockResolvedValue({ showSupportProjectToast: false });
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

  it("GET returns auth error when user is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Get(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`),
      { params },
    );

    expect(response.status).toBe(401);
    expect(mockGetPlaylistDetail).not.toHaveBeenCalled();
  });

  it("GET maps failures through createErrorResponse", async () => {
    const consoleSpy = suppressConsoleError();
    const failure = new Error("load failed");
    mockGetPlaylistDetail.mockRejectedValue(failure);

    const response = await Get(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`),
      { params },
    );

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure, {
      route: "/api/playlists/[id]",
    });
    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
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

  it("when a playlist becomes public and toast queues, PATCH includes support toast fields", async () => {
    const updatedDetail = playlistDetailFactory.build({
      id: playlistId,
      private: false,
    });
    mockUpdatePlaylistFields.mockResolvedValue(true);
    mockGetPlaylistDetail.mockResolvedValue(updatedDetail);
    const supportToastServer = await import(
      "src/lib/support-project-toast.server"
    );
    jest
      .mocked(supportToastServer.maybeQueueSupportToastAfterFirstPublicShare)
      .mockResolvedValue({
        showSupportProjectToast: true,
        supportProjectToastContext: "firstPublicShare",
      });

    const response = await Patch(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ private: false }),
      }),
      { params },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      playlist: updatedDetail,
      showSupportProjectToast: true,
      supportProjectToastContext: "firstPublicShare",
    });
  });

  it("PATCH returns auth error when user is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Patch(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ private: false }),
      }),
      { params },
    );

    expect(response.status).toBe(401);
    expect(mockUpdatePlaylistFields).not.toHaveBeenCalled();
  });

  it("PATCH returns 400 when the body fails validation", async () => {
    const response = await Patch(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "" }),
      }),
      { params },
    );

    expect(response.status).toBe(400);
    expect(mockUpdatePlaylistFields).not.toHaveBeenCalled();
  });

  it("PATCH returns 404 when updatePlaylistFields reports missing playlist", async () => {
    mockUpdatePlaylistFields.mockResolvedValue(false);

    const response = await Patch(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ private: false }),
      }),
      { params },
    );

    expect(response.status).toBe(404);
    expect(mockRevalidatePublicShareSeo).not.toHaveBeenCalled();
  });

  it("PATCH updates name and public description with share revalidation", async () => {
    const updatedDetail = playlistDetailFactory.build({ id: playlistId });
    mockUpdatePlaylistFields.mockResolvedValue(true);
    mockGetPlaylistDetail.mockResolvedValue(updatedDetail);

    const response = await Patch(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Renamed set",
          publicDescription: "For the crate page",
        }),
      }),
      { params },
    );

    expect(response.status).toBe(200);
    expect(mockUpdatePlaylistFields).toHaveBeenCalledWith(42, playlistId, {
      name: "Renamed set",
      publicDescription: "For the crate page",
    });
    expect(mockRevalidatePublicShareSeo).toHaveBeenCalledWith({
      kind: "playlist",
      id: playlistId,
    });
  });

  it("PATCH maps failures through createErrorResponse", async () => {
    const consoleSpy = suppressConsoleError();
    const failure = new Error("patch failed");
    mockUpdatePlaylistFields.mockRejectedValue(failure);

    const response = await Patch(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ private: false }),
      }),
      { params },
    );

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure, {
      route: "/api/playlists/[id]",
    });
    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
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

  it("DELETE returns auth error when user is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Delete(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "DELETE",
      }),
      { params },
    );

    expect(response.status).toBe(401);
    expect(mockDeletePlaylist).not.toHaveBeenCalled();
  });

  it("DELETE maps failures through createErrorResponse", async () => {
    const consoleSpy = suppressConsoleError();
    const failure = new Error("delete failed");
    mockDeletePlaylist.mockRejectedValue(failure);

    const response = await Delete(
      new NextRequest(`http://localhost/api/playlists/${playlistId}`, {
        method: "DELETE",
      }),
      { params },
    );

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure, {
      route: "/api/playlists/[id]",
    });
    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
  });
});
