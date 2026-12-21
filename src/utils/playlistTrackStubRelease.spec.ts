import { describe, expect, it } from "@jest/globals";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { buildStubReleaseForPlaylistTrack } from "src/utils/playlistTrackStubRelease";

describe("buildStubReleaseForPlaylistTrack", () => {
  it("returns null when the row has neither youtube_id nor discogs_release_id", () => {
    const row = playlistTrackRowFactory.opening({
      youtube_id: null,
      discogs_release_id: null,
    });

    expect(buildStubReleaseForPlaylistTrack(row)).toBeNull();
  });

  it("builds a stub from a persisted youtube_id without collection art", () => {
    const row = playlistTrackRowFactory.opening({
      instance_id: "4040",
      youtube_id: "dQw4w9WgXcQ",
      discogs_release_id: null,
    });

    const release = buildStubReleaseForPlaylistTrack(row);

    expect(release?.instance_id).toBe("4040");
    expect(release?.basic_information.thumb).toBe("");
    expect(release?.basic_information.cover_image).toBe("");
  });

  it("builds a stub from discogs_release_id when youtube_id is empty", () => {
    const row = playlistTrackRowFactory.opening({
      instance_id: "7777",
      youtube_id: null,
      discogs_release_id: 900_001,
      release_title: "Album title",
    });

    const release = buildStubReleaseForPlaylistTrack(row);

    expect(release?.instance_id).toBe("7777");
    expect(release?.basic_information.id).toBe(900_001);
    expect(release?.basic_information.title).toBe("Album title");
  });

  it("falls back to track_title when release_title is missing", () => {
    const row = playlistTrackRowFactory.opening({
      instance_id: "7777",
      youtube_id: "abc12345678",
      release_title: null,
      track_title: "Track only",
    });

    const release = buildStubReleaseForPlaylistTrack(row);

    expect(release?.basic_information.title).toBe("Track only");
  });
});
