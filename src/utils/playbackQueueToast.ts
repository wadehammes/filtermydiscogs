import type { ReactNode } from "react";
import { ACTION_TOAST_CLASS_NAMES } from "src/utils/actionToast";
import { toast } from "src/utils/toast";

export const showPersistentQueueAreaErrorToast = ({
  id,
  title,
  description,
  toastClassName,
  onClose,
  showClose = true,
  headerAction,
}: {
  id: string;
  title: string;
  description: ReactNode;
  toastClassName?: string;
  onClose?: () => void;
  showClose?: boolean;
  headerAction?: ReactNode;
}) => {
  toast.error(title, {
    id,
    duration: Number.POSITIVE_INFINITY,
    description,
    showClose,
    ...(headerAction !== undefined ? { headerAction } : {}),
    ...(onClose !== undefined ? { onClose } : {}),
    classNames: {
      toast: toastClassName ?? ACTION_TOAST_CLASS_NAMES.toast,
      description: ACTION_TOAST_CLASS_NAMES.description,
    },
  });
};

const playbackQueueTrackCountMessage = (
  action: "added" | "removed",
  trackCount: number,
): string => {
  const tracks = trackCount === 1 ? "1 track" : `${trackCount} tracks`;

  return action === "added"
    ? `Added ${tracks} to queue`
    : `Removed ${tracks} from queue`;
};

export const showPlaybackQueueSuccessToast = (trackCount: number): void => {
  toast.success(playbackQueueTrackCountMessage("added", trackCount));
};

export const showPlaybackQueueNoTracksToast = (): void => {
  toast.error("No playable tracks to queue");
};

export const showPlaybackQueueAllQueuedToast = (): void => {
  toast.error("All playable tracks are already in the queue");
};

export const showPlaybackQueueRemovedToast = (trackCount: number): void => {
  toast.success(playbackQueueTrackCountMessage("removed", trackCount));
};

export const showPlaybackQueueFetchErrorToast = (): void => {
  toast.error("Could not load release details");
};

export const showSimilarQueueTailToast = (): void => {
  toast.success("Added a related track from your collection to Up next.");
};
