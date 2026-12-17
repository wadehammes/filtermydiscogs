import { describe, expect, it } from "@jest/globals";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  buildPublicPlaylistSeoSummary,
  discogsReleasesForPublicPlaylistSeo,
} from "src/utils/buildPublicPlaylistFacetSummary";

describe("buildPublicPlaylistFacetSummary", () => {
  it("when tracks reference releases, dedupes releases in track order", () => {
    const first = releaseFactory.build();
    const second = releaseFactory.build();
    const releases = [first, second];

    if (!(first && second)) {
      throw new Error("expected two releases");
    }

    const tracks = [
      playlistTrackRowFactory.build({
        instance_id: String(first.instance_id),
        sort_order: 10,
      }),
      playlistTrackRowFactory.build({
        instance_id: String(first.instance_id),
        sort_order: 20,
        track_key: `${first.instance_id}:B1`,
      }),
      playlistTrackRowFactory.build({
        instance_id: String(second.instance_id),
        sort_order: 30,
      }),
    ];

    expect(
      discogsReleasesForPublicPlaylistSeo(tracks, releases).map(
        (release) => release.instance_id,
      ),
    ).toEqual([first.instance_id, second.instance_id]);
  });

  it("when releases share genres, builds playlist facet summary and intro", () => {
    const jazz = releaseFactory.build({
      basic_information: {
        genres: ["Jazz"],
        styles: ["Modal"],
        artists: [{ name: "Miles Davis" }],
      },
    });
    const electronic = releaseFactory.build({
      basic_information: {
        genres: ["Electronic"],
        styles: ["Ambient"],
        artists: [{ name: "Aphex Twin" }],
      },
    });
    const releases = [jazz, electronic];
    const tracks = releases.map((release, index) =>
      playlistTrackRowFactory.build({
        instance_id: String(release.instance_id),
        sort_order: (index + 1) * 10,
      }),
    );

    const summary = buildPublicPlaylistSeoSummary({
      totalTrackCount: tracks.length,
      releases: discogsReleasesForPublicPlaylistSeo(tracks, releases),
    });

    expect(summary.facetLine).toContain("A playlist");
    expect(summary.facetKeywords.length).toBeGreaterThan(0);
    expect(summary.intro).toContain("A playlist");
  });

  it("when there are no releases, uses browse intro without facet line", () => {
    const summary = buildPublicPlaylistSeoSummary({
      totalTrackCount: 5,
      releases: [],
    });

    expect(summary.facetLine).toBeNull();
    expect(summary.intro).toContain("5 tracks");
    expect(summary.intro).toContain("playlist");
  });
});
