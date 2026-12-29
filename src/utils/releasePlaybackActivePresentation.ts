import type {
  DiscogsTrack,
  DiscogsVideo,
} from "src/types/discogs-release-detail.types";
import {
  findVideoForTrack,
  parseYoutubeVideoId,
  type ReleasePlaybackMatchIndex,
} from "src/utils/releasePlayback";

export const resolveActivePlaybackVideo = ({
  previewVideo,
  activeTrack,
  videos,
  playbackMatchIndex,
}: {
  previewVideo: DiscogsVideo | null;
  activeTrack: DiscogsTrack | null;
  videos: DiscogsVideo[];
  playbackMatchIndex: ReleasePlaybackMatchIndex;
}): DiscogsVideo | null => {
  if (previewVideo) {
    return previewVideo;
  }

  if (!activeTrack) {
    return null;
  }

  return findVideoForTrack({
    track: activeTrack,
    videos,
    matchIndex: playbackMatchIndex,
  });
};

export const resolveActiveVideoId = (
  activeVideo: DiscogsVideo | null,
): string | null => (activeVideo ? parseYoutubeVideoId(activeVideo.uri) : null);

export const resolvePresentationActiveVideoId = (
  activeVideoId: string | null,
  userOverrideVideoId: string | null | undefined,
  embedVideoId: string | null = null,
): string | null => {
  const trimmedOverride = userOverrideVideoId?.trim();

  if (trimmedOverride) {
    return trimmedOverride;
  }

  const trimmedEmbed = embedVideoId?.trim();

  if (trimmedEmbed) {
    return trimmedEmbed;
  }

  return activeVideoId;
};

export const resolveIsPlaybackReady = ({
  isPlaying,
  playbackVideoId,
}: {
  isPlaying: boolean;
  playbackVideoId: string | null;
}): boolean => isPlaying && playbackVideoId !== null;

export const resolvePlaybackVideoId = ({
  transitionTargetVideoId = null,
  pendingTrackPosition,
  pendingPreviewVideoUri,
  embedVideoId,
  activeVideoId,
}: {
  transitionTargetVideoId?: string | null;
  pendingTrackPosition: string | null;
  pendingPreviewVideoUri: string | null;
  embedVideoId: string | null;
  activeVideoId: string | null;
}): string | null => {
  if (transitionTargetVideoId) {
    return transitionTargetVideoId;
  }

  if (pendingTrackPosition || pendingPreviewVideoUri) {
    return embedVideoId ?? activeVideoId;
  }

  return activeVideoId ?? embedVideoId;
};

export const resolveDockPlaybackVideoId = ({
  playbackDockTargetVideoId = null,
  transitionTargetVideoId = null,
  pendingTrackPosition,
  pendingPreviewVideoUri,
  embedVideoId,
  activeVideoId,
  nowPlayingYoutubeVideoId = null,
  playbackVideoUiLoadingTargetId = null,
}: {
  playbackDockTargetVideoId?: string | null;
  transitionTargetVideoId?: string | null;
  pendingTrackPosition: string | null;
  pendingPreviewVideoUri: string | null;
  embedVideoId: string | null;
  activeVideoId: string | null;
  nowPlayingYoutubeVideoId?: string | null;
  playbackVideoUiLoadingTargetId?: string | null;
}): string | null => {
  if (transitionTargetVideoId) {
    return transitionTargetVideoId;
  }

  const dockTarget = playbackDockTargetVideoId?.trim();

  if (dockTarget) {
    return dockTarget;
  }

  const fromSession = resolvePlaybackVideoId({
    transitionTargetVideoId: null,
    pendingTrackPosition,
    pendingPreviewVideoUri,
    embedVideoId,
    activeVideoId,
  });

  if (fromSession) {
    return fromSession;
  }

  const fromNowPlaying = nowPlayingYoutubeVideoId?.trim();

  if (fromNowPlaying) {
    return fromNowPlaying;
  }

  return playbackVideoUiLoadingTargetId?.trim() || null;
};

export const resolveIsDockProgressChromeVisible = ({
  isMiniPlayerVisible,
  playbackVideoId,
}: {
  isMiniPlayerVisible: boolean;
  playbackVideoId: string | null;
}): boolean => isMiniPlayerVisible && playbackVideoId !== null;

export const resolveCommittedSessionEmbedVideoId = ({
  matchedActiveVideoId,
  lastSyncedActiveVideoId,
  embedVideoId,
}: {
  matchedActiveVideoId: string | null;
  lastSyncedActiveVideoId: string | null;
  embedVideoId: string | null;
}): string | null => {
  const trimId = (value: string | null | undefined): string | null => {
    const next = value?.trim();
    return next ? next : null;
  };

  return (
    trimId(matchedActiveVideoId) ??
    trimId(lastSyncedActiveVideoId) ??
    trimId(embedVideoId)
  );
};

export const resolvePlayingUploadVideoId = ({
  lastSyncedActiveVideoId,
  activeVideoId,
}: {
  lastSyncedActiveVideoId: string | null;
  activeVideoId: string | null;
}): string | null => {
  const trimId = (value: string | null | undefined): string | null => {
    const next = value?.trim();
    return next ? next : null;
  };

  return trimId(lastSyncedActiveVideoId) ?? trimId(activeVideoId);
};

export const resolveNeedsPlaybackVideoSwitch = ({
  preparedEmbedVideoId,
  activeVideoId,
  replaySameTrack = false,
  forceEmbedReload = false,
  isPlaybackEmbedMounted = true,
}: {
  preparedEmbedVideoId: string | null;
  activeVideoId: string | null;
  replaySameTrack?: boolean;
  forceEmbedReload?: boolean;
  isPlaybackEmbedMounted?: boolean;
}): boolean => {
  if (forceEmbedReload && preparedEmbedVideoId !== null) {
    return true;
  }

  if (preparedEmbedVideoId !== null && !isPlaybackEmbedMounted) {
    return true;
  }

  if (
    !forceEmbedReload &&
    replaySameTrack &&
    preparedEmbedVideoId !== null &&
    preparedEmbedVideoId === activeVideoId
  ) {
    return false;
  }

  if (replaySameTrack && preparedEmbedVideoId !== null) {
    return true;
  }

  return (
    preparedEmbedVideoId !== null && preparedEmbedVideoId !== activeVideoId
  );
};

export const shouldBeginPlaybackVideoUiLoading = ({
  hasQueueItem,
  preparedEmbedVideoId,
  activeVideoId,
  replaySameTrack = false,
  forceEmbedReload = false,
  isPlaybackEmbedMounted = true,
}: {
  hasQueueItem: boolean;
  preparedEmbedVideoId: string | null;
  activeVideoId: string | null;
  replaySameTrack?: boolean;
  forceEmbedReload?: boolean;
  isPlaybackEmbedMounted?: boolean;
}): boolean => {
  if (!hasQueueItem) {
    return true;
  }

  if (preparedEmbedVideoId === null) {
    return true;
  }

  return resolveNeedsPlaybackVideoSwitch({
    preparedEmbedVideoId,
    activeVideoId,
    replaySameTrack,
    forceEmbedReload,
    isPlaybackEmbedMounted,
  });
};

export const shouldAllowAudibleEmbedPlaybackConfirm = ({
  signalConfirmed,
  isPlaybackVideoUiLoading,
  loadingTargetVideoId,
  activeVideoId,
  embedVideoId,
  transitionTargetVideoId,
  watchdogVideoId,
  matchedActiveVideoId = null,
  lastInfoDeliveryCurrentTime,
}: {
  signalConfirmed: boolean;
  isPlaybackVideoUiLoading: boolean;
  loadingTargetVideoId: string | null;
  activeVideoId: string | null;
  embedVideoId: string | null;
  transitionTargetVideoId: string | null;
  watchdogVideoId: string | null;
  matchedActiveVideoId?: string | null;
  lastInfoDeliveryCurrentTime?: number;
}): boolean => {
  if (!signalConfirmed) {
    return false;
  }

  if (!isPlaybackVideoUiLoading) {
    return true;
  }

  if (
    typeof lastInfoDeliveryCurrentTime === "number" &&
    lastInfoDeliveryCurrentTime > 0
  ) {
    return true;
  }

  return isEmbedAlignedForLoadingPlaybackConfirm({
    loadingTargetVideoId,
    activeVideoId,
    embedVideoId,
    transitionTargetVideoId,
    watchdogVideoId,
    matchedActiveVideoId,
  });
};

export const isEmbedAlignedForLoadingPlaybackConfirm = ({
  loadingTargetVideoId,
  activeVideoId,
  embedVideoId,
  transitionTargetVideoId,
  watchdogVideoId,
  matchedActiveVideoId = null,
}: {
  loadingTargetVideoId: string | null;
  activeVideoId: string | null;
  embedVideoId: string | null;
  transitionTargetVideoId: string | null;
  watchdogVideoId: string | null;
  matchedActiveVideoId?: string | null;
}): boolean => {
  const loadingTarget = loadingTargetVideoId?.trim() ?? null;
  const committedEmbed = embedVideoId?.trim() ?? null;
  const sessionVideoId =
    loadingTarget !== null &&
    committedEmbed !== null &&
    loadingTarget === committedEmbed
      ? committedEmbed
      : (matchedActiveVideoId?.trim() ?? activeVideoId?.trim() ?? null);

  if (
    doesPlaybackVideoUiLoadingTargetMatch({
      loadingTargetVideoId: loadingTargetVideoId,
      activeVideoId: sessionVideoId,
      embedVideoId,
      transitionTargetVideoId,
    })
  ) {
    return true;
  }

  if (
    watchdogVideoId !== null &&
    sessionVideoId !== null &&
    watchdogVideoId === sessionVideoId.trim()
  ) {
    return true;
  }

  return (
    watchdogVideoId !== null &&
    embedVideoId !== null &&
    embedVideoId === watchdogVideoId
  );
};

export const doesPlaybackVideoUiLoadingTargetMatch = ({
  loadingTargetVideoId,
  activeVideoId,
  embedVideoId,
  transitionTargetVideoId,
}: {
  loadingTargetVideoId: string | null;
  activeVideoId: string | null;
  embedVideoId: string | null;
  transitionTargetVideoId: string | null;
}): boolean => {
  if (loadingTargetVideoId === null) {
    return true;
  }

  return (
    activeVideoId === loadingTargetVideoId ||
    embedVideoId === loadingTargetVideoId ||
    transitionTargetVideoId === loadingTargetVideoId
  );
};

export const shouldClearPlaybackVideoTransition = ({
  transitionTargetVideoId,
  activeVideoId,
  pendingTrackPosition,
  pendingPreviewVideoUri,
}: {
  transitionTargetVideoId: string | null;
  activeVideoId: string | null;
  pendingTrackPosition: string | null;
  pendingPreviewVideoUri: string | null;
}): boolean =>
  transitionTargetVideoId !== null &&
  pendingTrackPosition === null &&
  pendingPreviewVideoUri === null &&
  activeVideoId === transitionTargetVideoId;

export const resolveActivePlaybackTrackTitle = ({
  activeTrackTitle,
  playbackTrackTitleOverride,
}: {
  activeTrackTitle: string | null | undefined;
  playbackTrackTitleOverride: string | null;
}): string | null => {
  const override = playbackTrackTitleOverride?.trim();

  if (override) {
    return override;
  }

  return activeTrackTitle?.trim() ?? null;
};

export const resolveActivePlaybackTitle = ({
  isReleasePreview,
  previewTitle,
  trackTitle,
}: {
  isReleasePreview: boolean;
  previewTitle: string | null;
  trackTitle: string | null;
}): string | null => (isReleasePreview ? previewTitle : trackTitle);

export const resolveActiveTrackPosition = ({
  isReleasePreview,
  trackPosition,
}: {
  isReleasePreview: boolean;
  trackPosition: string | null;
}): string | null => (isReleasePreview ? null : trackPosition);
