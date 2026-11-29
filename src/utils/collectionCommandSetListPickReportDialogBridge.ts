import type { CollectionCommandSetListPickReportSession } from "src/utils/collectionCommandSetListPickReportSession.types";
import type { CollectionCommandSetListPreviewRow } from "src/utils/collectionCommandSetListReleases";

export type CollectionCommandSetListPickReportOpenRequest =
  CollectionCommandSetListPickReportSession & {
    row: CollectionCommandSetListPreviewRow;
  };

type OpenCollectionCommandSetListPickReportDialog = (
  request: CollectionCommandSetListPickReportOpenRequest,
) => void;

let openCollectionCommandSetListPickReportDialogImpl: OpenCollectionCommandSetListPickReportDialog | null =
  null;

export const registerCollectionCommandSetListPickReportDialogOpen = (
  onOpen: OpenCollectionCommandSetListPickReportDialog,
) => {
  openCollectionCommandSetListPickReportDialogImpl = onOpen;

  return () => {
    openCollectionCommandSetListPickReportDialogImpl = null;
  };
};

export const openCollectionCommandSetListPickReportDialog = (
  request: CollectionCommandSetListPickReportOpenRequest,
): void => {
  openCollectionCommandSetListPickReportDialogImpl?.(request);
};
