import { describe, expect, it } from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import { PLAYLIST_TRACK_VOTE_UP } from "src/constants/playlistTrackVote.constants";
import { addPlaylistTrackBodyFactory } from "src/tests/factories/AddPlaylistTrackBody.factory";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import { playlistSummaryFactory } from "src/tests/factories/PlaylistSummary.factory";
import { playlistTrackVoteResponseFactory } from "src/tests/factories/PlaylistTrackVoteResponse.factory";
import { publicPlaylistEngagementResponseFactory } from "src/tests/factories/PublicPlaylistEngagementResponse.factory";
import { publicPlaylistResponseFactory } from "src/tests/factories/PublicPlaylistResponse.factory";
import {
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
  votePublicPlaylistTrack,
} from "./playlists";

describe("fetchPlaylists", () => {
  it("returns playlists from the API", async () => {
    const playlists = [playlistSummaryFactory.build()];
    mockFetchJsonOnce("get", "/api/playlists", { playlists });

    await expect(fetchPlaylists()).resolves.toEqual(playlists);
  });

  it("passes trackKey when filtering membership", async () => {
    const playlists = [playlistSummaryFactory.build({ containsTrack: true })];
    mockFetchJsonOnce("get", "/api/playlists?trackKey=123%3AA1", { playlists });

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
    mockFetchJsonOnce("post", "/api/playlists", { playlist });

    await expect(
      createPlaylist({ name: "Morning", publicDescription: "test" }),
    ).resolves.toEqual(playlist);
  });
});

describe("fetchPlaylist", () => {
  it("returns playlist detail", async () => {
    const playlist = playlistDetailFactory.build();
    mockFetchJsonOnce("get", `/api/playlists/${playlist.id}`, { playlist });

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

  it("throws ApiFetchError on 404", async () => {
    mockFetchErrorOnce("post", "/api/playlists/public/missing/view", 404);

    await expect(recordPublicPlaylistView("missing")).rejects.toMatchObject({
      status: 404,
      message: "Playlist not found or is private",
    });
  });
});

describe("recordPublicPlaylistPlay", () => {
  it("throws ApiFetchError on 404", async () => {
    mockFetchErrorOnce("post", "/api/playlists/public/missing/play", 404);

    await expect(recordPublicPlaylistPlay("missing")).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("votePublicPlaylistTrack", () => {
  it("submits a vote", async () => {
    const vote = playlistTrackVoteResponseFactory.afterUpVote({
      track_key: "1:A1",
    });
    mockFetchJsonOnce("post", "/api/playlists/public/pub-id/tracks/vote", vote);

    await expect(
      votePublicPlaylistTrack("pub-id", {
        track_key: vote.track_key,
        vote: PLAYLIST_TRACK_VOTE_UP,
      }),
    ).resolves.toEqual(vote);
  });

  it("throws ApiFetchError on 404", async () => {
    mockFetchErrorOnce(
      "post",
      "/api/playlists/public/missing/tracks/vote",
      404,
    );

    await expect(
      votePublicPlaylistTrack("missing", {
        track_key: "1:A1",
        vote: PLAYLIST_TRACK_VOTE_UP,
      }),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe("updatePlaylist", () => {
  it("patches playlist fields", async () => {
    const playlist = playlistDetailFactory.build({ name: "Renamed" });
    mockFetchJsonOnce("patch", `/api/playlists/${playlist.id}`, { playlist });

    await expect(
      updatePlaylist(playlist.id, { name: "Renamed" }),
    ).resolves.toEqual(playlist);
  });
});

describe("deletePlaylist", () => {
  it("deletes without a body on success", async () => {
    mockFetchJsonOnce("delete", "/api/playlists/playlist-id", {});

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
    mockFetchJsonOnce("post", "/api/playlists/playlist-id/tracks", {
      sort_order: 1000,
    });

    await expect(addTrackToPlaylist("playlist-id", body)).resolves.toEqual({
      sort_order: 1000,
    });
  });
});

describe("removeTrackFromPlaylist", () => {
  it("deletes a track row", async () => {
    mockFetchJsonOnce("delete", "/api/playlists/playlist-id/tracks", {});

    await expect(
      removeTrackFromPlaylist("playlist-id", "9:A1"),
    ).resolves.toBeUndefined();
  });
});

describe("reorderPlaylistTracks", () => {
  it("puts track key order", async () => {
    mockFetchJsonOnce("put", "/api/playlists/playlist-id/tracks", {});

    await expect(
      reorderPlaylistTracks("playlist-id", ["b", "a"]),
    ).resolves.toBeUndefined();
  });
});
