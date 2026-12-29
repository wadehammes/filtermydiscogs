import { describe, expect, it } from "@jest/globals";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  mapPublicPlaylistClickedRowPlayback,
  mapPublicPlaylistPlayAllPlayback,
} from "src/utils/mapPublicPlaylistClickedRowPlayback";

describe("mapPublicPlaylistClickedRowPlayback", () => {
  it("maps the clicked payload row and the remaining payload rows to queue items", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        track_title: "Second",
        sort_order: 2,
        youtube_id: "5ynnHPjoeDE",
      }),
      playlistTrackRowFactory.opening({
        track_key: "9001:B1",
        track_position: "B1",
        track_title: "Third",
        sort_order: 3,
        youtube_id: "q-GedQ1iT3U",
      }),
    ];

    const mapped = mapPublicPlaylistClickedRowPlayback({
      orderedTracks: tracks,
      clickedTrackKey: "9001:A2",
      releases: [release],
    });

    expect(mapped?.startItem.trackPosition).toBe("A2");
    expect(mapped?.startItem.trackTitle).toBe("Second");
    expect(mapped?.startItem.youtubeVideoId).toBe("5ynnHPjoeDE");
    expect(mapped?.upcomingQueue).toHaveLength(1);
    expect(mapped?.upcomingQueue[0]?.trackPosition).toBe("B1");
    expect(mapped?.upcomingQueue[0]?.youtubeVideoId).toBe("q-GedQ1iT3U");
  });

  it("keeps a saved payload YouTube id when the release is already in the payload map", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [
      playlistTrackRowFactory.opening({
        youtube_id: "staleId12345",
        youtube_id_user_set: false,
      }),
    ];

    const mapped = mapPublicPlaylistClickedRowPlayback({
      orderedTracks: tracks,
      clickedTrackKey: "9001:A1",
      releases: [release],
    });

    expect(mapped?.startItem.youtubeVideoId).toBe("staleId12345");
  });

  it("returns null when the clicked row is missing from the payload", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [playlistTrackRowFactory.opening()];

    expect(
      mapPublicPlaylistClickedRowPlayback({
        orderedTracks: tracks,
        clickedTrackKey: "missing-key",
        releases: [release],
      }),
    ).toBeNull();
  });

  it("returns null when the clicked row cannot map to a queue item", () => {
    const tracks = [
      playlistTrackRowFactory.opening({
        youtube_id: null,
        discogs_release_id: null,
      }),
    ];

    expect(
      mapPublicPlaylistClickedRowPlayback({
        orderedTracks: tracks,
        clickedTrackKey: "9001:A1",
        releases: [],
      }),
    ).toBeNull();
  });
});

describe("mapPublicPlaylistPlayAllPlayback", () => {
  it("maps the first playable payload row and the remaining payload rows", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "9002",
        track_key: "9002:A1",
        youtube_id: null,
        discogs_release_id: null,
      }),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        track_title: "Second",
        sort_order: 2,
        youtube_id: "5ynnHPjoeDE",
      }),
      playlistTrackRowFactory.opening({
        track_key: "9001:B1",
        track_position: "B1",
        track_title: "Third",
        sort_order: 3,
        youtube_id: "q-GedQ1iT3U",
      }),
    ];

    const mapped = mapPublicPlaylistPlayAllPlayback({
      orderedTracks: tracks,
      releases: [release],
    });

    expect(mapped?.startItem.trackPosition).toBe("A2");
    expect(mapped?.upcomingQueue).toHaveLength(1);
    expect(mapped?.upcomingQueue[0]?.trackPosition).toBe("B1");
  });
});
