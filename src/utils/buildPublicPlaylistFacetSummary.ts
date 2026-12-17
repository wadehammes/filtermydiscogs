import type { DiscogsRelease } from "src/types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import {
  collectPublicCrateFacetHighlights,
  formatPublicCrateFacetLine,
  formatPublicCrateFacetTagsLine,
  listPublicCrateFacetPillLabels,
  type PublicCrateSeoSummary,
} from "src/utils/buildPublicCrateFacetSummary";

export type PublicPlaylistSeoSummary = PublicCrateSeoSummary;

export const discogsReleasesForPublicPlaylistSeo = (
  tracks: readonly PlaylistTrackRow[],
  releases: readonly DiscogsRelease[],
): readonly DiscogsRelease[] => {
  const releaseByInstanceId = new Map(
    releases.map((release) => [String(release.instance_id), release]),
  );
  const seenInstanceIds = new Set<string>();
  const ordered: DiscogsRelease[] = [];

  for (const track of tracks) {
    const release = releaseByInstanceId.get(track.instance_id);

    if (!release || seenInstanceIds.has(track.instance_id)) {
      continue;
    }

    seenInstanceIds.add(track.instance_id);
    ordered.push(release);
  }

  return ordered;
};

const formatPublicPlaylistFacetLine = (
  highlights: ReturnType<typeof collectPublicCrateFacetHighlights>,
  releases: readonly DiscogsRelease[],
): string | null => {
  const collectionLine = formatPublicCrateFacetLine(highlights, releases);

  if (!collectionLine) {
    return null;
  }

  return collectionLine.replace(/^A collection /, "A playlist ");
};

export const buildPublicPlaylistSeoSummary = ({
  totalTrackCount,
  releases,
}: {
  totalTrackCount: number;
  releases: readonly DiscogsRelease[];
}): PublicPlaylistSeoSummary => {
  const highlights = collectPublicCrateFacetHighlights(releases);
  const facetKeywords = listPublicCrateFacetPillLabels(highlights);
  const facetLine = formatPublicPlaylistFacetLine(highlights, releases);
  const facetTagsLine = formatPublicCrateFacetTagsLine(highlights);
  const countLabel = `${totalTrackCount} track${totalTrackCount !== 1 ? "s" : ""}`;
  const browseIntro =
    totalTrackCount > 0
      ? `Listen to ${countLabel} from this shared Discogs playlist on FilterMyDisco.gs.`
      : "Shared Discogs playlist on FilterMyDisco.gs.";
  const intro = facetLine ?? browseIntro;

  return {
    intro,
    facetLine,
    facetTagsLine,
    facetKeywords,
    facetHighlights: highlights,
    releaseLines: [],
  };
};
