export const PLAYLIST_COLLECTION_STILL_LOADING_TOAST =
  "Collection is still loading.";

export const formatPlaylistSkippedNotInCollectionToast = (
  skippedCount: number,
): string =>
  `${skippedCount} track${skippedCount === 1 ? "" : "s"} skipped. Not in your collection.`;
