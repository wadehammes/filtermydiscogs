import { siteCanonicalUrl } from "src/constants/siteMetadata";
import type { PublicPlaylistResponse } from "src/types/playlist.types";
import { definedProps } from "src/utils/definedProps";
import { buildSchemaOrgGraph } from "src/utils/structuredData/buildSchemaOrgGraph";
import { siteGraphIds } from "src/utils/structuredData/siteGraphIds";

export type BuildPublicPlaylistJsonLdOptions = {
  playlistDescription?: string | null;
  facetKeywords?: readonly string[];
};

export const buildPublicPlaylistJsonLd = (
  playlistId: string,
  payload: PublicPlaylistResponse,
  options?: BuildPublicPlaylistJsonLdOptions,
): Record<string, unknown> => {
  const canonical = siteCanonicalUrl(`/playlist/${playlistId}`);
  const sortedTracks = [...payload.tracks].sort(
    (left, right) => left.sort_order - right.sort_order,
  );

  const recordings = sortedTracks.map((track, index) => {
    const artistName = track.artist?.trim();
    const releaseListenUrl =
      track.discogs_release_id !== null
        ? siteCanonicalUrl(`/release/${track.discogs_release_id}`)
        : undefined;

    return definedProps({
      "@type": "MusicRecording",
      position: index + 1,
      name: track.track_title,
      url: releaseListenUrl,
      ...(artistName
        ? { byArtist: { "@type": "MusicGroup", name: artistName } }
        : {}),
      ...(track.release_title
        ? { inAlbum: { "@type": "MusicAlbum", name: track.release_title } }
        : {}),
    });
  });

  const ownerDescription = payload.playlist.publicDescription?.trim() ?? "";
  const generatedDescription = options?.playlistDescription?.trim() ?? "";
  const description = ownerDescription || generatedDescription || undefined;
  const keywords =
    options?.facetKeywords && options.facetKeywords.length > 0
      ? options.facetKeywords.join(", ")
      : undefined;

  return buildSchemaOrgGraph([
    definedProps({
      "@type": "MusicPlaylist",
      "@id": `${canonical}#playlist`,
      name: payload.playlist.name,
      url: canonical,
      numTracks: sortedTracks.length,
      description,
      keywords,
      track: recordings.length > 0 ? recordings : undefined,
      publisher: { "@id": siteGraphIds().website },
    }) as Record<string, unknown>,
  ]);
};
