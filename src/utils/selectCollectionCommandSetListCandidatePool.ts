import { COLLECTION_COMMAND_SET_LIST_PICK_MIN } from "src/constants/collectionCommandSetList.constants";
import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";
import { buildCollectionCommandSetListStyleConstraints } from "src/utils/collectionCommandSetListStyleConstraints";
import { narrowCollectionCommandSetListCandidates } from "src/utils/narrowCollectionCommandSetListCandidates";

export const selectCollectionCommandSetListCandidatePool = ({
  candidates,
  prompt,
  collectionStyleTags,
}: {
  candidates: readonly CollectionCommandSetListCandidate[];
  prompt: string;
  collectionStyleTags: readonly string[];
}): CollectionCommandSetListCandidate[] => {
  const trimmedPrompt = prompt.trim();
  if (!trimmedPrompt || candidates.length === 0) {
    return [...candidates];
  }

  const constraints = buildCollectionCommandSetListStyleConstraints({
    prompt: trimmedPrompt,
    candidates,
    ...(collectionStyleTags.length > 0
      ? { facetStyleTags: collectionStyleTags }
      : {}),
  });

  if (constraints.includeStyles.length === 0) {
    return [...candidates];
  }

  const narrowed = narrowCollectionCommandSetListCandidates({
    candidates,
    constraints,
  });

  if (narrowed.length >= COLLECTION_COMMAND_SET_LIST_PICK_MIN) {
    return narrowed;
  }

  return [...candidates];
};
