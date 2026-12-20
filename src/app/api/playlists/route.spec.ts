import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { playlistSummaryFactory } from "src/tests/factories/PlaylistSummary.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

jest.mock("src/lib/playlist.server", () => ({
  listPlaylistsForUser: jest.fn(),
  createPlaylist: jest.fn(),
}));

jest.mock("src/lib/support-project-toast.server", () => ({
  maybeQueueSupportToastAfterFirstPlaylist: jest.fn(),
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

type RouteModule = typeof import("src/app/api/playlists/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type PlaylistServerModule = typeof import("src/lib/playlist.server");

let Get: RouteModule["GET"];
let Post: RouteModule["POST"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockListPlaylistsForUser: jest.MockedFunction<
  PlaylistServerModule["listPlaylistsForUser"]
>;
let mockCreatePlaylist: jest.MockedFunction<
  PlaylistServerModule["createPlaylist"]
>;
let mockCreateErrorResponse: jest.MockedFunction<
  ApiHelpersModule["createErrorResponse"]
>;

const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: 42,
});

beforeAll(async () => {
  const [routeModule, apiHelpers, playlistServer] = await Promise.all([
    import("src/app/api/playlists/route"),
    import("src/lib/api-helpers"),
    import("src/lib/playlist.server"),
  ]);

  Get = routeModule.GET;
  Post = routeModule.POST;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockListPlaylistsForUser = jest.mocked(playlistServer.listPlaylistsForUser);
  mockCreatePlaylist = jest.mocked(playlistServer.createPlaylist);
  mockCreateErrorResponse = jest.mocked(apiHelpers.createErrorResponse);
});

describe("/api/playlists", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    const supportToastServer = await import(
      "src/lib/support-project-toast.server"
    );
    jest
      .mocked(supportToastServer.maybeQueueSupportToastAfterFirstPlaylist)
      .mockResolvedValue({ showSupportProjectToast: false });
  });

  it("GET returns playlists for the verified user", async () => {
    const playlists = [playlistSummaryFactory.empty()];
    mockListPlaylistsForUser.mockResolvedValue(playlists);

    const response = await Get(
      new NextRequest("http://localhost/api/playlists"),
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ playlists });
    expect(mockListPlaylistsForUser).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      undefined,
    );
  });

  it("GET passes trackKey to listPlaylistsForUser when provided", async () => {
    const playlists = [playlistSummaryFactory.empty({ containsTrack: true })];
    mockListPlaylistsForUser.mockResolvedValue(playlists);

    const response = await Get(
      new NextRequest(
        "http://localhost/api/playlists?trackKey=instance-1%3AA1",
      ),
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ playlists });
    expect(mockListPlaylistsForUser).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      { trackKey: "instance-1:A1" },
    );
  });

  it("POST creates a playlist for the verified user", async () => {
    const created = playlistSummaryFactory.empty({ name: "Sunday" });
    mockCreatePlaylist.mockResolvedValue(created);

    const response = await Post(
      new NextRequest("http://localhost/api/playlists", {
        method: "POST",
        body: JSON.stringify({
          name: "Sunday",
          publicDescription: "Morning warm-up set.",
        }),
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(response.status).toBe(201);
    expect(mockCreatePlaylist).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      "Sunday",
      "Morning warm-up set.",
    );
  });

  it("GET returns auth error when verification fails", async () => {
    const authError = NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 },
    );
    mockGetVerifiedUser.mockResolvedValue({ error: authError });

    const response = await Get(
      new NextRequest("http://localhost/api/playlists"),
    );

    expect(response.status).toBe(401);
    expect(mockListPlaylistsForUser).not.toHaveBeenCalled();
  });

  it("GET returns 400 when trackKey query is empty", async () => {
    const response = await Get(
      new NextRequest("http://localhost/api/playlists?trackKey="),
    );

    expect(response.status).toBe(400);
    expect(mockListPlaylistsForUser).not.toHaveBeenCalled();
  });

  it("GET maps listPlaylistsForUser failures through createErrorResponse", async () => {
    const failure = new Error("list failed");
    mockListPlaylistsForUser.mockRejectedValue(failure);

    const response = await Get(
      new NextRequest("http://localhost/api/playlists"),
    );

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure, {
      route: "/api/playlists",
    });
    expect(response.status).toBe(500);
  });

  it("when first playlist queues a toast, POST includes support toast fields", async () => {
    const created = playlistSummaryFactory.empty({ name: "Deep cuts" });
    mockCreatePlaylist.mockResolvedValue(created);
    const supportToastServer = await import(
      "src/lib/support-project-toast.server"
    );
    jest
      .mocked(supportToastServer.maybeQueueSupportToastAfterFirstPlaylist)
      .mockResolvedValue({
        showSupportProjectToast: true,
        supportProjectToastContext: "firstPlaylist",
      });

    const response = await Post(
      new NextRequest("http://localhost/api/playlists", {
        method: "POST",
        body: JSON.stringify({ name: "Deep cuts" }),
        headers: { "Content-Type": "application/json" },
      }),
    );
    const json = await response.json();

    expect(response.status).toBe(201);
    expect(json).toEqual({
      playlist: created,
      showSupportProjectToast: true,
      supportProjectToastContext: "firstPlaylist",
    });
  });

  it("POST requests write rate limiting and returns created playlist JSON", async () => {
    const created = playlistSummaryFactory.empty({ name: "Deep cuts" });
    mockCreatePlaylist.mockResolvedValue(created);

    const response = await Post(
      new NextRequest("http://localhost/api/playlists", {
        method: "POST",
        body: JSON.stringify({ name: "Deep cuts" }),
        headers: { "Content-Type": "application/json" },
      }),
    );
    const json = await response.json();

    expect(response.status).toBe(201);
    expect(json).toEqual({ playlist: created });
    expect(mockGetVerifiedUser).toHaveBeenCalledWith(
      expect.any(NextRequest),
      true,
    );
    expect(mockCreatePlaylist).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      "Deep cuts",
      undefined,
    );
  });

  it("POST returns auth error when verification fails", async () => {
    const authError = NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 },
    );
    mockGetVerifiedUser.mockResolvedValue({ error: authError });

    const response = await Post(
      new NextRequest("http://localhost/api/playlists", {
        method: "POST",
        body: JSON.stringify({ name: "Sunday" }),
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(response.status).toBe(401);
    expect(mockCreatePlaylist).not.toHaveBeenCalled();
  });

  it("POST returns 400 when the body fails validation", async () => {
    const response = await Post(
      new NextRequest("http://localhost/api/playlists", {
        method: "POST",
        body: JSON.stringify({ name: "   " }),
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(response.status).toBe(400);
    expect(mockCreatePlaylist).not.toHaveBeenCalled();
  });

  it("POST maps createPlaylist failures through createErrorResponse", async () => {
    const failure = new Error("create failed");
    mockCreatePlaylist.mockRejectedValue(failure);

    const response = await Post(
      new NextRequest("http://localhost/api/playlists", {
        method: "POST",
        body: JSON.stringify({ name: "Sunday" }),
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure, {
      route: "/api/playlists",
    });
    expect(response.status).toBe(500);
  });
});
