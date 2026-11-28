import { COLLECTION_COMMAND_SET_LIST_PICK_MIN } from "src/constants/collectionCommandSetList.constants";
import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";
import {
  type CollectionCommandSetListStyleConstraints,
  candidateMatchesSetListStyleConstraints,
} from "src/utils/collectionCommandSetListStyleConstraints";

export const narrowCollectionCommandSetListCandidates = ({
  candidates,
  constraints,
}: {
  candidates: readonly CollectionCommandSetListCandidate[];
  constraints: CollectionCommandSetListStyleConstraints;
}): CollectionCommandSetListCandidate[] => {
  const afterExcludes = candidates.filter((candidate) =>
    candidateMatchesSetListStyleConstraints(candidate, {
      ...constraints,
      includeStyles: [],
    }),
  );

  if (constraints.includeStyles.length === 0) {
    return [...afterExcludes];
  }

  const afterIncludes = afterExcludes.filter((candidate) =>
    candidateMatchesSetListStyleConstraints(candidate, constraints),
  );

  if (afterIncludes.length >= COLLECTION_COMMAND_SET_LIST_PICK_MIN) {
    return afterIncludes;
  }

  return [...afterExcludes];
};
