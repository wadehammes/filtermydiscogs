import { siteCanonicalUrl } from "src/constants/siteMetadata";
import type { PublicPlaylistResponse } from "src/types/playlist.types";
import { definedProps } from "src/utils/definedProps";
import { buildSchemaOrgGraph } from "src/utils/structuredData/buildSchemaOrgGraph";
import { siteGraphIds } from "src/utils/structuredData/siteGraphIds";

export const buildPublicPlaylistJsonLd = (
  playlistId: string,
  payload: PublicPlaylistResponse,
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

  return buildSchemaOrgGraph([
    definedProps({
      "@type": "MusicPlaylist",
      "@id": `${canonical}#playlist`,
      name: payload.playlist.name,
      url: canonical,
      numTracks: sortedTracks.length,
      description: payload.playlist.publicDescription?.trim() || undefined,
      track: recordings.length > 0 ? recordings : undefined,
      publisher: { "@id": siteGraphIds().website },
    }) as Record<string, unknown>,
  ]);
};
