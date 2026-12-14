import { siteCanonicalUrl } from "src/constants/siteMetadata";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";
import { definedProps } from "src/utils/definedProps";
import { resolveDiscogsReleaseDetailCoverUri } from "src/utils/discogsReleaseArt";
import { formatDiscogsCreditNames } from "src/utils/releaseDisplay";
import { flattenTracklist } from "src/utils/releasePlayback";
import { buildSchemaOrgGraph } from "src/utils/structuredData/buildSchemaOrgGraph";
import { siteGraphIds } from "src/utils/structuredData/siteGraphIds";

const buildMusicGroup = (artistName: string) => ({
  "@type": "MusicGroup",
  name: artistName,
});

export const buildPublicReleaseJsonLd = (
  releaseId: string,
  detail: DiscogsReleaseDetail,
): Record<string, unknown> => {
  const canonical = siteCanonicalUrl(`/release/${releaseId}`);
  const artistName = formatDiscogsCreditNames(detail.artists);
  const coverUri = resolveDiscogsReleaseDetailCoverUri(detail);
  const flattened = flattenTracklist(detail.tracklist ?? []);
  const tracks = flattened
    .filter((track) => track.type_ !== "heading")
    .map((track, index) =>
      definedProps({
        "@type": "MusicRecording",
        name: track.title,
        position: index + 1,
        ...(artistName ? { byArtist: buildMusicGroup(artistName) } : {}),
      }),
    );

  const communityRating = detail.community?.rating;
  const aggregateRating =
    communityRating &&
    typeof communityRating.average === "number" &&
    typeof communityRating.count === "number" &&
    communityRating.count > 0
      ? {
          "@type": "AggregateRating",
          ratingValue: communityRating.average,
          ratingCount: communityRating.count,
        }
      : undefined;

  const year =
    typeof detail.year === "number" && detail.year > 0
      ? detail.year
      : undefined;

  return buildSchemaOrgGraph([
    definedProps({
      "@type": "MusicAlbum",
      "@id": `${canonical}#album`,
      name: detail.title,
      url: canonical,
      sameAs: detail.uri,
      image: coverUri?.trim() ? coverUri : undefined,
      byArtist: artistName ? buildMusicGroup(artistName) : undefined,
      datePublished: year,
      aggregateRating,
      track: tracks.length > 0 ? tracks : undefined,
      publisher: { "@id": siteGraphIds().website },
    }) as Record<string, unknown>,
  ]);
};
