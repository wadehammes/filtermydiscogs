import { COLLECTION_COMMAND_CREATE_CRATE_PROGRESS_CREATING } from "src/constants/collectionCommand.constants";

export type CollectionCommandCrateFromPreviewProgress =
  | { phase: "creating" }
  | { phase: "adding"; processed: number; total: number };

export const resolveCollectionCommandCrateFromPreviewLoadingText = (
  progress: CollectionCommandCrateFromPreviewProgress,
): string => {
  if (progress.phase === "creating") {
    return COLLECTION_COMMAND_CREATE_CRATE_PROGRESS_CREATING;
  }

  return `Adding releases… (${progress.processed}/${progress.total})`;
};
