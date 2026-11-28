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
import { selectCollectionCommandSetListCandidatePool } from "src/utils/selectCollectionCommandSetListCandidatePool";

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
  collectionStyleTags?: readonly string[];
};

export const buildCollectionCommandSetListCandidates = (
  releases: readonly DiscogsRelease[],
  options?: BuildCollectionCommandSetListCandidatesOptions,
): CollectionCommandSetListCandidate[] => {
  const allRows = mapReleasesToSetListCatalogRows(releases);
  const prompt = options?.prompt?.trim() ?? "";
  const collectionStyleTags = options?.collectionStyleTags ?? [];

  const pool = selectCollectionCommandSetListCandidatePool({
    candidates: allRows,
    prompt,
    collectionStyleTags,
  });

  return diversifyCollectionCommandSetListCandidates({
    candidates: pool,
    maxCount: COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX,
    maxPerArtist: COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX_PER_ARTIST,
    shuffleSeed: hashCollectionCommandPromptSeed(prompt),
  });
};
