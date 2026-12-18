export const shouldPersistentIframeOwnEmbedLoad = ({
  isPlaybackEmbedMounted,
  hasRegisteredPlaybackIframe,
}: {
  isPlaybackEmbedMounted: boolean;
  hasRegisteredPlaybackIframe: boolean;
}): boolean => isPlaybackEmbedMounted || hasRegisteredPlaybackIframe;

export const shouldProviderImperativeLoadEmbed = (params: {
  isPlaybackEmbedMounted: boolean;
  hasRegisteredPlaybackIframe: boolean;
}): boolean => !shouldPersistentIframeOwnEmbedLoad(params);

export const shouldDeferProviderEmbedImperativeSync = ({
  playbackIframe,
}: {
  playbackIframe: HTMLIFrameElement | null;
}): boolean => playbackIframe === null;

export const shouldRegisterIframeImperativeLoadEmbed = ({
  isIframeElementChange,
  isRebindAfterUnregister,
  pendingPlayFromGesture,
  embedVideoId,
}: {
  isIframeElementChange: boolean;
  isRebindAfterUnregister: boolean;
  pendingPlayFromGesture: boolean;
  embedVideoId: string | null;
}): boolean =>
  pendingPlayFromGesture &&
  embedVideoId !== null &&
  (isIframeElementChange || isRebindAfterUnregister);

export const shouldKickEmbedPlaybackOnInitialIframeRegister = ({
  previousIframe,
  iframe,
  embedVideoId,
  isPaused,
  isPlaying,
}: {
  previousIframe: HTMLIFrameElement | null;
  iframe: HTMLIFrameElement | null;
  embedVideoId: string | null;
  isPaused: boolean;
  isPlaying: boolean;
}): boolean =>
  iframe !== null &&
  previousIframe === null &&
  !isPaused &&
  isPlaying &&
  embedVideoId !== null;
