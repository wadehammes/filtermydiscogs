import type { CollectionCommandIntent } from "src/lib/validation/collectionCommand.schemas";
import {
  COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
  type CollectionCommandFeedbackOutputSnapshot,
} from "src/lib/validation/collectionCommandFeedback.schemas";
import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";
import type { CollectionCommandPreviewFact } from "src/utils/collectionCommandPreview";
import { definedProps } from "src/utils/definedProps";

export const buildCollectionCommandFeedbackOutputSnapshot = ({
  previewSetList,
  preview,
  previewIntent,
}: {
  previewSetList: CollectionCommandSetListRecommendation | null;
  preview: { matchCount: number; facts: CollectionCommandPreviewFact[] } | null;
  previewIntent: CollectionCommandIntent | null;
}): CollectionCommandFeedbackOutputSnapshot | null => {
  if (previewSetList) {
    return {
      version: COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
      setList: previewSetList,
    };
  }

  if (!preview) {
    return null;
  }

  return {
    version: COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
    matchCount: preview.matchCount,
    facts: preview.facts,
    ...definedProps({
      intent: previewIntent ?? undefined,
    }),
  };
};
