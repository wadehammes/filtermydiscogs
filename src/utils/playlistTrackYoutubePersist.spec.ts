import { describe, expect, it } from "@jest/globals";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import {
  buildUserTrackYoutubeOverrideBodyFromPlaylistTrack,
  resolvePlaylistTrackQueueYoutubeVideoId,
  resolveYoutubeIdToSyncOnPlaylistPlay,
} from "src/utils/playlistTrackYoutubePersist";

describe("resolveYoutubeIdToSyncOnPlaylistPlay", () => {
  it("returns null when the user has set youtube_id", () => {
    const row = playlistTrackRowFactory.opening({
      youtube_id: "staleId12345",
      youtube_id_user_set: true,
    });

    expect(resolveYoutubeIdToSyncOnPlaylistPlay(row, "e2eNorm0001")).toBeNull();
  });

  it("returns Discogs id when the row is empty and not user-set", () => {
    const row = playlistTrackRowFactory.opening({
      youtube_id: null,
      youtube_id_user_set: false,
    });

    expect(resolveYoutubeIdToSyncOnPlaylistPlay(row, "e2eNorm0001")).toBe(
      "e2eNorm0001",
    );
  });

  it("returns Discogs id when auto row id differs from current Discogs match", () => {
    const row = playlistTrackRowFactory.opening({
      youtube_id: "staleId12345",
      youtube_id_user_set: false,
    });

    expect(resolveYoutubeIdToSyncOnPlaylistPlay(row, "e2eNorm0001")).toBe(
      "e2eNorm0001",
    );
  });

  it("returns null when auto row id already matches Discogs", () => {
    const row = playlistTrackRowFactory.opening({
      youtube_id: "e2eNorm0001",
      youtube_id_user_set: false,
    });

    expect(resolveYoutubeIdToSyncOnPlaylistPlay(row, "e2eNorm0001")).toBeNull();
  });

  it("returns null when Discogs embed is missing for auto-sync", () => {
    const row = playlistTrackRowFactory.opening({
      youtube_id: null,
      youtube_id_user_set: false,
    });

    expect(resolveYoutubeIdToSyncOnPlaylistPlay(row, null)).toBeNull();
  });
});

describe("resolvePlaylistTrackQueueYoutubeVideoId", () => {
  it("returns user-set row id without requiring Discogs embed", () => {
    const row = playlistTrackRowFactory.opening({
      youtube_id: "staleId12345",
      youtube_id_user_set: true,
    });

    expect(resolvePlaylistTrackQueueYoutubeVideoId(row, null)).toBe(
      "staleId12345",
    );
  });

  it("keeps the stored row id when Discogs embed is unavailable", () => {
    const row = playlistTrackRowFactory.opening({
      youtube_id: "staleId12345",
      youtube_id_user_set: false,
    });

    expect(resolvePlaylistTrackQueueYoutubeVideoId(row, null)).toBe(
      "staleId12345",
    );
  });

  it("plays the current Discogs embed when the auto-synced row id is stale", () => {
    const row = playlistTrackRowFactory.opening({
      youtube_id: "staleId12345",
      youtube_id_user_set: false,
    });

    expect(resolvePlaylistTrackQueueYoutubeVideoId(row, "e2eNorm0001")).toBe(
      "e2eNorm0001",
    );
  });
});

describe("buildUserTrackYoutubeOverrideBodyFromPlaylistTrack", () => {
  it("builds a PATCH body with youtube_id_user_set", () => {
    const track = playlistTrackRowFactory.opening({
      youtube_id: null,
      youtube_id_user_set: false,
    });

    expect(
      buildUserTrackYoutubeOverrideBodyFromPlaylistTrack(
        track,
        "e2eNorm0001",
        false,
      ),
    ).toEqual({
      track_key: track.track_key,
      track_title: track.track_title,
      track_position: track.track_position,
      instance_id: String(track.instance_id),
      youtube_id: "e2eNorm0001",
      youtube_id_user_set: false,
      artist: track.artist,
      release_title: track.release_title,
    });
  });
});
