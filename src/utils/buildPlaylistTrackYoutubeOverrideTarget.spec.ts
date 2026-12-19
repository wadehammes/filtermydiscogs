import { describe, expect, it } from "@jest/globals";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { buildPlaylistTrackYoutubeOverrideTarget } from "src/utils/buildPlaylistTrackYoutubeOverrideTarget";

describe("buildPlaylistTrackYoutubeOverrideTarget", () => {
  it("maps playlist row fields for the YouTube override dialog", () => {
    const track = playlistTrackRowFactory.opening({
      youtube_id: "dQw4w9WgXcQ",
      discogs_release_id: 249_504,
    });

    expect(buildPlaylistTrackYoutubeOverrideTarget(track)).toEqual({
      trackKey: track.track_key,
      trackPosition: track.track_position,
      trackTitle: track.track_title,
      instanceId: String(track.instance_id),
      artist: track.artist,
      releaseTitle: track.release_title,
      discogsReleaseId: 249_504,
      initialYoutubeId: "dQw4w9WgXcQ",
      hasDefaultYoutubeEmbed: true,
      initialPreviewVideoId: "dQw4w9WgXcQ",
    });
  });

  it("treats empty youtube_id as unset", () => {
    const track = playlistTrackRowFactory.opening({ youtube_id: null });

    expect(buildPlaylistTrackYoutubeOverrideTarget(track)).toMatchObject({
      initialYoutubeId: null,
      hasDefaultYoutubeEmbed: false,
      initialPreviewVideoId: null,
    });
  });
});
