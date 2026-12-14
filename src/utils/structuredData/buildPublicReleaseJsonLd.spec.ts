import { describe, expect, it } from "@jest/globals";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { buildPublicReleaseJsonLd } from "src/utils/structuredData/buildPublicReleaseJsonLd";

const graphNode = (jsonLd: Record<string, unknown>) => {
  const node = (jsonLd["@graph"] as Record<string, unknown>[])[0];
  if (!node) {
    throw new Error("expected graph node");
  }
  return node;
};

describe("buildPublicReleaseJsonLd", () => {
  it("when detail resolves, emits MusicAlbum with tracks and Discogs sameAs", () => {
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      community: { rating: { average: 4.5, count: 12 } },
    });

    const jsonLd = buildPublicReleaseJsonLd(String(detail.id), detail);
    const album = graphNode(jsonLd);

    expect(album["@type"]).toBe("MusicAlbum");
    expect(album.sameAs).toBe(detail.uri);
    expect(album.url).toBe(`https://www.filtermydisco.gs/release/${detail.id}`);
    expect(Array.isArray(album.track)).toBe(true);
    expect((album.track as unknown[]).length).toBeGreaterThan(0);
    expect(album.aggregateRating).toEqual({
      "@type": "AggregateRating",
      ratingValue: 4.5,
      ratingCount: 12,
    });
  });

  it("when the tracklist includes a heading row, skips it and keeps playable recordings only", () => {
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      tracklist: [
        discogsTrackFactory.build({
          position: "",
          title: "Side A",
          type_: "heading",
        }),
        discogsTrackFactory.build({
          position: "A",
          title: "Opening",
          type_: "track",
        }),
      ],
      images: [{ uri: "https://i.discogs.com/cover.jpg" }],
      year: 1984,
    });

    const jsonLd = buildPublicReleaseJsonLd(String(detail.id), detail);
    const album = graphNode(jsonLd);
    const recordings = album.track as Record<string, unknown>[];

    expect(recordings).toHaveLength(1);
    expect(recordings[0]?.name).toBe("Opening");
    expect(album.image).toBe("https://i.discogs.com/cover.jpg");
    expect(album.datePublished).toBe(1984);
  });

  it("when artists and community rating are absent, omits optional album fields", () => {
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      artists: [],
      community: { rating: { average: 4.5, count: 0 } },
      tracklist: [],
      images: [],
    });

    const jsonLd = buildPublicReleaseJsonLd(String(detail.id), detail);
    const album = graphNode(jsonLd);

    expect(album.byArtist).toBeUndefined();
    expect(album.aggregateRating).toBeUndefined();
    expect(album.track).toBeUndefined();
    expect(album.image).toBeUndefined();
  });

  it("when cover uri is an empty string, omits image on the album node", () => {
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      images: [{ uri: "   " }],
      tracklist: [],
    });

    const jsonLd = buildPublicReleaseJsonLd(String(detail.id), detail);
    const album = graphNode(jsonLd);

    expect(album.image).toBeUndefined();
  });
});
