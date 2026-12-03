import {
  COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX,
  COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX_PER_ARTIST,
} from "src/constants/collectionCommandSetList.constants";
import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";
import type { DiscogsRelease } from "src/types";
import {
  diversifyCollectionCommandSetListCandidates,
  hashCollectionCommandPromptSeed,
} from "src/utils/diversifyCollectionCommandSetListCandidates";
import { mapDiscogsReleaseToSetListCatalogRow } from "src/utils/mapDiscogsReleaseToSetListCatalogRow";

const mapReleasesToSetListCatalogRows = (
  releases: readonly DiscogsRelease[],
): CollectionCommandSetListCandidate[] => {
  const rows: CollectionCommandSetListCandidate[] = [];

  for (const release of releases) {
    const row = mapDiscogsReleaseToSetListCatalogRow(release);
    if (row) {
      rows.push(row);
    }
  }

  return rows;
};

export type BuildCollectionCommandSetListCandidatesOptions = {
  prompt?: string;
};

export const buildCollectionCommandSetListCandidates = (
  releases: readonly DiscogsRelease[],
  options?: BuildCollectionCommandSetListCandidatesOptions,
): CollectionCommandSetListCandidate[] => {
  const allRows = mapReleasesToSetListCatalogRows(releases);
  const prompt = options?.prompt?.trim() ?? "";

  return diversifyCollectionCommandSetListCandidates({
    candidates: allRows,
    maxCount: COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX,
    maxPerArtist: COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX_PER_ARTIST,
    shuffleSeed: hashCollectionCommandPromptSeed(prompt),
  });
};
