import type { CollectionCommandIntent } from "src/lib/validation/collectionCommand.schemas";
import {
  COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
  type CollectionCommandFeedbackOutputSnapshot,
} from "src/lib/validation/collectionCommandFeedback.schemas";
import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";
import { buildCollectionCommandFeedbackOutputSnapshot } from "src/utils/buildCollectionCommandFeedbackOutputSnapshot";
import type { CollectionCommandSentryFeedbackContext } from "src/utils/buildCollectionCommandSentryFeedbackMessage";
import type { CollectionCommandPreviewFact } from "src/utils/collectionCommandPreview";
import { definedProps } from "src/utils/definedProps";

const emptyFilterSnapshot = (): CollectionCommandFeedbackOutputSnapshot => ({
  version: COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
  matchCount: 0,
  facts: [],
});

export const buildCollectionCommandFeedbackContext = ({
  prompt,
  interpretError,
  preview,
  previewSetList,
  previewIntent,
}: {
  prompt: string;
  interpretError?: string;
  preview: { matchCount: number; facts: CollectionCommandPreviewFact[] } | null;
  previewSetList: CollectionCommandSetListRecommendation | null;
  previewIntent: CollectionCommandIntent | null;
}): CollectionCommandSentryFeedbackContext => {
  const outputSnapshot =
    buildCollectionCommandFeedbackOutputSnapshot({
      previewSetList,
      preview,
      previewIntent,
    }) ?? emptyFilterSnapshot();

  const feedbackMode = previewSetList ? "setList" : "filter";

  return {
    prompt,
    feedbackMode,
    outputSnapshot,
    ...definedProps({
      interpretError,
      preview: preview ?? undefined,
    }),
  };
};
