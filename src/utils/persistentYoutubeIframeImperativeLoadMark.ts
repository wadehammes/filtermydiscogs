let imperativeLoadDispatchedVideoId: string | null = null;

export const markPersistentYoutubeIframeImperativeLoadDispatched = (
  videoId: string,
): void => {
  imperativeLoadDispatchedVideoId = videoId;
};

export const shouldSkipPersistentYoutubeIframeImperativeLoad = (
  videoId: string,
): boolean => {
  if (imperativeLoadDispatchedVideoId !== videoId) {
    return false;
  }

  imperativeLoadDispatchedVideoId = null;
  return true;
};

export const resetPersistentYoutubeIframeImperativeLoadMark = (): void => {
  imperativeLoadDispatchedVideoId = null;
};
