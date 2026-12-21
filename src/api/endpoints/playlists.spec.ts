import { describe, expect, it } from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import { addPlaylistTrackApiResponseFactory } from "src/tests/factories/AddPlaylistTrackApiResponse.factory";
import { addPlaylistTrackBodyFactory } from "src/tests/factories/AddPlaylistTrackBody.factory";
import { emptyJsonResponseFactory } from "src/tests/factories/EmptyJsonResponse.factory";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import { playlistDetailApiResponseFactory } from "src/tests/factories/PlaylistDetailApiResponse.factory";
import { playlistSummaryFactory } from "src/tests/factories/PlaylistSummary.factory";
import { playlistSummaryApiResponseFactory } from "src/tests/factories/PlaylistSummaryApiResponse.factory";
import { playlistsListApiResponseFactory } from "src/tests/factories/PlaylistsListApiResponse.factory";
import { publicPlaylistEngagementResponseFactory } from "src/tests/factories/PublicPlaylistEngagementResponse.factory";
import { publicPlaylistResponseFactory } from "src/tests/factories/PublicPlaylistResponse.factory";
import {
  expectLastFetchCalledWith,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import {
  addTrackToPlaylist,
  createPlaylist,
  deletePlaylist,
  fetchPlaylist,
  fetchPlaylists,
  fetchPublicPlaylist,
  recordPublicPlaylistPlay,
  recordPublicPlaylistView,
  removeTrackFromPlaylist,
  reorderPlaylistTracks,
  updatePlaylist,
} from "./playlists";

describe("fetchPlaylists", () => {
  it("returns playlists from the API", async () => {
    const playlists = [playlistSummaryFactory.build()];
    mockFetchJsonOnce(
      "get",
      "/api/playlists",
      playlistsListApiResponseFactory.withPlaylists(playlists),
    );

    await expect(fetchPlaylists()).resolves.toEqual(playlists);
  });

  it("passes trackKey when filtering membership", async () => {
    const playlists = [playlistSummaryFactory.build({ containsTrack: true })];
    mockFetchJsonOnce(
      "get",
      "/api/playlists?trackKey=123%3AA1",
      playlistsListApiResponseFactory.withPlaylists(playlists),
    );

    await expect(fetchPlaylists({ trackKey: "123:A1" })).resolves.toEqual(
      playlists,
    );
  });

  it("throws ApiFetchError when the response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/playlists", 503, { error: "Unavailable" });

    const error = await fetchPlaylists().catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiFetchError);
    expect(error).toMatchObject({ message: "Unavailable", status: 503 });
  });
});

describe("createPlaylist", () => {
  it("creates a playlist", async () => {
    const playlist = playlistSummaryFactory.build({ name: "Morning" });
    mockFetchJsonOnce(
      "post",
      "/api/playlists",
      playlistSummaryApiResponseFactory.wrap(playlist),
    );

    await expect(
      createPlaylist({ name: "Morning", publicDescription: "test" }),
    ).resolves.toEqual({ playlist });
  });
});

describe("fetchPlaylist", () => {
  it("returns playlist detail", async () => {
    const playlist = playlistDetailFactory.build();
    mockFetchJsonOnce(
      "get",
      `/api/playlists/${playlist.id}`,
      playlistDetailApiResponseFactory.wrap(playlist),
    );

    await expect(fetchPlaylist(playlist.id)).resolves.toEqual(playlist);
  });
});

describe("fetchPublicPlaylist", () => {
  it("returns the public payload", async () => {
    const body = publicPlaylistResponseFactory.build();
    mockFetchJsonOnce("get", `/api/playlists/public/${body.playlist.id}`, body);

    await expect(fetchPublicPlaylist(body.playlist.id)).resolves.toEqual(body);
  });

  it("throws when the playlist is missing or private", async () => {
    mockFetchErrorOnce("get", "/api/playlists/public/missing", 404);

    await expect(fetchPublicPlaylist("missing")).rejects.toThrow(
      "Playlist not found or is private",
    );
  });
});

describe("recordPublicPlaylistView", () => {
  it("records a view", async () => {
    const body = publicPlaylistEngagementResponseFactory.build();
    mockFetchJsonOnce("post", "/api/playlists/public/pub-id/view", body);

    await expect(recordPublicPlaylistView("pub-id")).resolves.toEqual(body);
  });

  it("throws ApiFetchError when the playlist is missing or private", async () => {
    mockFetchErrorOnce("post", "/api/playlists/public/missing/view", 404);

    const error = await recordPublicPlaylistView("missing").catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ApiFetchError);
    expect(error).toMatchObject({
      status: 404,
      message: "Playlist not found or is private",
    });
  });
});

describe("recordPublicPlaylistPlay", () => {
  it("posts play engagement for an encoded public playlist id", async () => {
    const body = publicPlaylistEngagementResponseFactory.build();
    mockFetchJsonOnce("post", "/api/playlists/public/my%2Flist/play", body);

    await expect(recordPublicPlaylistPlay("my/list")).resolves.toEqual(body);

    expectLastFetchCalledWith("/api/playlists/public/my%2Flist/play", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });
  });
});

describe("updatePlaylist", () => {
  it("patches playlist fields", async () => {
    const playlist = playlistDetailFactory.build({ name: "Renamed" });
    mockFetchJsonOnce(
      "patch",
      `/api/playlists/${playlist.id}`,
      playlistDetailApiResponseFactory.wrap(playlist),
    );

    await expect(
      updatePlaylist(playlist.id, { name: "Renamed" }),
    ).resolves.toEqual({ playlist });
  });
});

describe("deletePlaylist", () => {
  it("deletes without a body on success", async () => {
    mockFetchJsonOnce(
      "delete",
      "/api/playlists/playlist-id",
      emptyJsonResponseFactory.build(),
    );

    await expect(deletePlaylist("playlist-id")).resolves.toBeUndefined();
  });
});

describe("addTrackToPlaylist", () => {
  it("returns the new sort order", async () => {
    const body = addPlaylistTrackBodyFactory.opening({
      track_key: "9:A1",
      discogs_release_id: 9,
      instance_id: "9",
    });
    const added = addPlaylistTrackApiResponseFactory.build();
    mockFetchJsonOnce("post", "/api/playlists/playlist-id/tracks", added);

    await expect(addTrackToPlaylist("playlist-id", body)).resolves.toEqual(
      added,
    );
  });
});

describe("removeTrackFromPlaylist", () => {
  it("deletes a track row", async () => {
    mockFetchJsonOnce(
      "delete",
      "/api/playlists/playlist-id/tracks",
      emptyJsonResponseFactory.build(),
    );

    await expect(
      removeTrackFromPlaylist("playlist-id", "9:A1"),
    ).resolves.toBeUndefined();
  });
});

describe("reorderPlaylistTracks", () => {
  it("puts track key order", async () => {
    mockFetchJsonOnce(
      "put",
      "/api/playlists/playlist-id/tracks",
      emptyJsonResponseFactory.build(),
    );

    await expect(
      reorderPlaylistTracks("playlist-id", ["b", "a"]),
    ).resolves.toBeUndefined();
  });
});
