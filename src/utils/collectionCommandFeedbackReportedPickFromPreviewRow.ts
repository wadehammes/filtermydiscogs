import type { CollectionCommandSentryFeedbackReportedPick } from "src/utils/buildCollectionCommandSentryFeedbackMessage";
import type { CollectionCommandSetListPreviewRow } from "src/utils/collectionCommandSetListReleases";
import { definedProps } from "src/utils/definedProps";

export const collectionCommandFeedbackReportedPickFromPreviewRow = (
  row: CollectionCommandSetListPreviewRow,
): CollectionCommandSentryFeedbackReportedPick => ({
  position: row.position,
  releaseId: row.releaseId,
  role: row.role,
  rationale: row.rationale,
  ...definedProps({
    artist: row.artist,
    title: row.title,
  }),
});
