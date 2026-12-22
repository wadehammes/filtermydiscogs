import { describe, expect, it } from "@jest/globals";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { labelFactory } from "src/tests/factories/Label.factory";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  formatPlaylistTracksTotalDuration,
  resolvePlaylistTrackDurationFromDiscogsDetail,
  resolvePlaylistTrackReleaseMetaLine,
} from "src/utils/playlistTrackDisplay";

describe("resolvePlaylistTrackReleaseMetaLine", () => {
  it("prefers catalog number from the release when present", () => {
    const release = releaseFactory.withDisplayDefaults({
      instance_id: "9001",
      basic_information: {
        title: "Moodita EP",
        labels: [labelFactory.build({ name: "HSBRGV", catno: "HSBRGV015" })],
      },
    });

    expect(
      resolvePlaylistTrackReleaseMetaLine(
        { release_title: "Moodita EP" },
        release,
      ),
    ).toBe("HSBRGV015");
  });

  it("falls back to stored release title without a release row", () => {
    expect(
      resolvePlaylistTrackReleaseMetaLine({ release_title: "Gaia EP" }, null),
    ).toBe("Gaia EP");
  });
});

describe("resolvePlaylistTrackDurationFromDiscogsDetail", () => {
  it("returns the Discogs tracklist duration for the row position", () => {
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      tracklist: [
        discogsTrackFactory.build({
          position: "A1",
          title: "Opening",
          duration: "4:05",
        }),
      ],
    });

    expect(resolvePlaylistTrackDurationFromDiscogsDetail("A1", detail)).toBe(
      "4:05",
    );
  });

  it("returns null when the position is not on the release", () => {
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos();

    expect(
      resolvePlaylistTrackDurationFromDiscogsDetail("Z9", detail),
    ).toBeNull();
  });
});

describe("formatPlaylistTracksTotalDuration", () => {
  it("sums known track durations into a clock label", () => {
    const opening = playlistTrackRowFactory.opening({
      track_key: "9001:A",
    });
    const closing = playlistTrackRowFactory.opening({
      track_key: "9001:B",
    });

    expect(
      formatPlaylistTracksTotalDuration({
        tracks: [opening, closing],
        durationByTrackKey: new Map([
          [opening.track_key, "3:32"],
          [closing.track_key, "4:10"],
        ]),
      }),
    ).toBe("7:42");
  });

  it("uses hours when the playlist runs past 59 minutes", () => {
    const track = playlistTrackRowFactory.opening({
      track_key: "9001:A",
    });

    expect(
      formatPlaylistTracksTotalDuration({
        tracks: [track],
        durationByTrackKey: new Map([[track.track_key, "1:02:03"]]),
      }),
    ).toBe("1:02:03");
  });

  it("returns null when no track has a parseable duration", () => {
    const track = playlistTrackRowFactory.opening();

    expect(
      formatPlaylistTracksTotalDuration({
        tracks: [track],
        durationByTrackKey: new Map(),
      }),
    ).toBeNull();
  });
});
