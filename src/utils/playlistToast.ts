import {
  formatPlaylistSkippedNotInCollectionToast,
  PLAYLIST_COLLECTION_STILL_LOADING_TOAST,
} from "src/constants/playlistPlaybackCopy.constants";
import { toast } from "src/utils/toast";

export const showPlaylistTrackAddedToast = (playlistName: string): void => {
  toast.success(`Added to ${playlistName}`);
};

export const showPlaylistTrackRemovedToast = (playlistName: string): void => {
  toast.success(`Removed from ${playlistName}`);
};

export const showPlaylistSkippedNotInCollectionToast = (
  skippedCount: number,
): void => {
  toast.error(formatPlaylistSkippedNotInCollectionToast(skippedCount));
};

export const showPlaylistCollectionStillLoadingToast = (): void => {
  toast.error(PLAYLIST_COLLECTION_STILL_LOADING_TOAST);
};

export const showPlaylistTracksAddedToast = (
  trackCount: number,
  playlistName: string,
): void => {
  const label =
    trackCount === 1
      ? `Added 1 track to ${playlistName}`
      : `Added ${trackCount} tracks to ${playlistName}`;

  toast.success(label);
};
