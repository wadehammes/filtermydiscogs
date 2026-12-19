export const formatPlaylistSkippedNotInCollectionToast = (
  skippedCount: number,
): string =>
  `${skippedCount} track${skippedCount === 1 ? "" : "s"} skipped. No saved video or not in your collection.`;

export const PLAYLIST_TRACK_NOT_PLAYABLE_TOAST =
  "This track is not ready to play. Add a YouTube video from the row menu or open the release in your collection.";
