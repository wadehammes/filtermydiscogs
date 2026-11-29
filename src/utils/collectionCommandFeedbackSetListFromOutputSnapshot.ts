import type { CollectionCommandFeedbackOutputSnapshot } from "src/lib/validation/collectionCommandFeedback.schemas";
import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";

export const collectionCommandFeedbackSetListFromOutputSnapshot = (
  outputSnapshot: CollectionCommandFeedbackOutputSnapshot,
): CollectionCommandSetListRecommendation | null => {
  if (!("setList" in outputSnapshot)) {
    return null;
  }

  return outputSnapshot.setList;
};
