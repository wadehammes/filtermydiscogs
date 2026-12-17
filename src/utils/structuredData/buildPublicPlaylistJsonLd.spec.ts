import { describe, expect, it } from "@jest/globals";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { publicPlaylistInfoFactory } from "src/tests/factories/PublicPlaylistInfo.factory";
import { publicPlaylistResponseFactory } from "src/tests/factories/PublicPlaylistResponse.factory";
import { buildPublicPlaylistJsonLd } from "src/utils/structuredData/buildPublicPlaylistJsonLd";

const graphNode = (jsonLd: Record<string, unknown>) => {
  const node = (jsonLd["@graph"] as Record<string, unknown>[])[0];
  if (!node) {
    throw new Error("expected graph node");
  }
  return node;
};

describe("buildPublicPlaylistJsonLd", () => {
  it("emits MusicPlaylist with ordered track recordings", () => {
    const payload = publicPlaylistResponseFactory.build();
    const playlistId = payload.playlist.id;

    const jsonLd = buildPublicPlaylistJsonLd(playlistId, payload);
    const playlist = graphNode(jsonLd);

    expect(playlist["@type"]).toBe("MusicPlaylist");
    expect(playlist.url).toBe(
      `https://www.filtermydisco.gs/playlist/${playlistId}`,
    );
    expect(playlist.numTracks).toBe(payload.tracks.length);
    expect(Array.isArray(playlist.track)).toBe(true);
  });

  it("when tracks omit release ids and artists, still lists recordings and playlist description", () => {
    const playlistId = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
    const payload = publicPlaylistResponseFactory.build({
      playlist: publicPlaylistInfoFactory.build({
        id: playlistId,
        publicDescription: "Shared set for guests",
      }),
      tracks: [
        playlistTrackRowFactory.build({
          sort_order: 20,
          artist: null,
          release_title: null,
          discogs_release_id: null,
        }),
        playlistTrackRowFactory.build({
          sort_order: 10,
          artist: "Artist",
          release_title: "Album",
          discogs_release_id: 42,
        }),
      ],
    });

    const jsonLd = buildPublicPlaylistJsonLd(playlistId, payload);
    const playlist = graphNode(jsonLd);
    const recordings = playlist.track as Record<string, unknown>[];

    expect(playlist.description).toBe("Shared set for guests");
    expect(recordings[0]?.position).toBe(1);
    expect(recordings[0]?.url).toBe("https://www.filtermydisco.gs/release/42");
    expect(recordings[1]?.url).toBeUndefined();
  });

  it("when facet options are provided and there is no owner blurb, uses generated description and keywords", () => {
    const playlistId = "cccccccc-bbbb-cccc-dddd-eeeeeeeeeeee";
    const payload = publicPlaylistResponseFactory.build({
      playlist: publicPlaylistInfoFactory.build({
        id: playlistId,
        publicDescription: null,
      }),
    });

    const jsonLd = buildPublicPlaylistJsonLd(playlistId, payload, {
      playlistDescription: "A playlist rooted in Electronic.",
      facetKeywords: ["Electronic", "Ambient"],
    });
    const playlist = graphNode(jsonLd);

    expect(playlist.description).toBe("A playlist rooted in Electronic.");
    expect(playlist.keywords).toBe("Electronic, Ambient");
  });

  it("when public description is only whitespace, omits description on the playlist", () => {
    const playlistId = "bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee";
    const payload = publicPlaylistResponseFactory.build({
      playlist: publicPlaylistInfoFactory.build({
        id: playlistId,
        publicDescription: "   ",
      }),
      tracks: [],
    });

    const jsonLd = buildPublicPlaylistJsonLd(playlistId, payload);
    const playlist = graphNode(jsonLd);

    expect(playlist.description).toBeUndefined();
    expect(playlist.track).toBeUndefined();
  });
});
