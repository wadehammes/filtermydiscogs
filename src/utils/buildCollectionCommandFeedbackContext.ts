import type { CollectionCommandIntent } from "src/lib/validation/collectionCommand.schemas";
import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";
import {
  COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
  type CollectionCommandFeedbackOutputSnapshot,
} from "src/lib/validation/collectionCommandFeedback.schemas";
import type { CollectionCommandSetListPreviewRow } from "src/utils/collectionCommandSetListReleases";
import type { CollectionCommandPreviewFact } from "src/utils/collectionCommandPreview";
import {
  type CollectionCommandSentryFeedbackContext,
  type CollectionCommandSentryFeedbackReportedPick,
} from "src/utils/buildCollectionCommandSentryFeedbackMessage";
import { buildCollectionCommandFeedbackOutputSnapshot } from "src/utils/buildCollectionCommandFeedbackOutputSnapshot";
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
  reportedPickRow,
}: {
  prompt: string;
  interpretError?: string;
  preview: { matchCount: number; facts: CollectionCommandPreviewFact[] } | null;
  previewSetList: CollectionCommandSetListRecommendation | null;
  previewIntent: CollectionCommandIntent | null;
  reportedPickRow?: CollectionCommandSetListPreviewRow;
}): CollectionCommandSentryFeedbackContext => {
  const outputSnapshot =
    buildCollectionCommandFeedbackOutputSnapshot({
      previewSetList,
      preview,
      previewIntent,
    }) ?? emptyFilterSnapshot();

  const feedbackMode = previewSetList ? "setList" : "filter";

  const setListPicks = previewSetList?.picks.map((pick) => ({
    position: pick.position,
    releaseId: pick.releaseId,
    role: pick.role,
    rationale: pick.rationale,
  }));

  const reportedPick: CollectionCommandSentryFeedbackReportedPick | undefined =
    reportedPickRow
      ? {
          position: reportedPickRow.position,
          releaseId: reportedPickRow.releaseId,
          role: reportedPickRow.role,
          rationale: reportedPickRow.rationale,
          ...definedProps({
            artist: reportedPickRow.artist,
            title: reportedPickRow.title,
          }),
        }
      : undefined;

  return {
    prompt,
    feedbackMode,
    outputSnapshot,
    ...definedProps({
      interpretError,
      preview: preview ?? undefined,
      setListPreview: previewSetList
        ? {
            pickCount: previewSetList.picks.length,
            setTitle: previewSetList.setTitle,
          }
        : undefined,
      setListPicks,
      reportedPick,
    }),
  };
};