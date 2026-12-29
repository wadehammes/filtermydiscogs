"use client";

import { type Dispatch, type RefObject, useCallback } from "react";
import {
  trackPlaybackQueued,
  trackPlaybackStarted,
} from "src/analytics/productAnalyticsEvents";
import {
  createSimilarQueueMode,
  type SimilarQueueMode,
} from "src/hooks/useReleasePlaybackSimilarQueue.hook";
import type { PlaybackSkipSurface } from "src/lib/sentry/playbackSkipSentryDetails.types";
import type { DiscogsRelease, DiscogsTrack } from "src/types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import type {
  AddPreviewToQueueParams,
  AddToQueueParams,
  RemoveAlbumTracksFromQueueParams,
  StartPlaybackParams,
  StartReleasePreviewParams,
} from "src/types/releasePlaybackContext.types";
import { definedProps } from "src/utils/definedProps";
import {
  type PlaybackEmbedSessionState,
  selectEmbedPlaybackConfirmed,
} from "src/utils/playbackEmbedSession";
import {
  appendQueueItem,
  createPreviewQueueItem,
  createQueueItem,
  findQueueItemIndex,
  isReleaseAlbumTrackQueueItem,
  removeQueueItemAtIndex,
  reorderQueueItems,
} from "src/utils/playbackQueue";
import {
  isQueueItemTrackTitlePlaceholder,
  resolveQueueItemPersistedYoutubeVideoId,
} from "src/utils/playbackQueuePresentation";
import { isQueueItemReplayOfActiveSession } from "src/utils/playbackQueueReplay";
import type { PlaybackSessionAction } from "src/utils/playbackSessionState";
import { resetPlaybackSkipLogToast } from "src/utils/playbackSkippedTrackToast";
import { isSameReleaseInstance } from "src/utils/releaseNotes";
import { parseYoutubeVideoId } from "src/utils/releasePlayback";
import {
  resolveCommittedSessionEmbedVideoId,
  resolveNeedsPlaybackVideoSwitch,
  resolvePlayingUploadVideoId,
  shouldBeginPlaybackVideoUiLoading,
} from "src/utils/releasePlaybackActivePresentation";
import {
  findQueueItemTrackResolutionIndex,
  resolvePlayQueueItemPendingTrackPlay,
} from "src/utils/releasePlaybackPendingResolution";
import {
  clearPersistedReleasePlayback,
  toPersistedQueueItem,
  writePersistedReleasePlayback,
} from "src/utils/releasePlaybackStorage";
import {
  recordTrackPlayFromQueueItem,
  resetUserTrackRecordingSession,
} from "src/utils/userTrackRecording";

export interface PlayQueueItemOptions {
  autoplay?: boolean;
  forceEmbedReloadAfterUnavailableSkip?: boolean;
  rebuildAlbumQueue?: boolean;
  sameUploadQueueAdvance?: boolean;
  sameUploadSettleResetProgress?: boolean;
  startPaused?: boolean;
  youtubeVideoId?: string;
}

const suppressSimilarQueueTailIfNeeded = (
  removedItems: PlaybackQueueItem[],
  similarQueueSuppressedAfterClearRef: RefObject<boolean>,
  similarQueueModeRef: RefObject<SimilarQueueMode>,
  similarQueueGenerationRef: RefObject<number>,
) => {
  if (!removedItems.some((item) => item.fromSimilarRelease === true)) {
    return;
  }

  similarQueueSuppressedAfterClearRef.current = true;
  similarQueueModeRef.current = createSimilarQueueMode(false);
  similarQueueGenerationRef.current += 1;
};

interface QueueActionRefs {
  awaitingResumeGestureRef: RefObject<boolean>;
  pendingPlayFromGestureRef: RefObject<boolean>;
  shouldRebuildAlbumQueueRef: RefObject<boolean>;
  similarQueueModeRef: RefObject<SimilarQueueMode>;
  similarQueueGenerationRef: RefObject<number>;
  extendQueueWithSimilarReleasesRef: RefObject<boolean>;
  similarQueueTailToastShownRef: RefObject<boolean>;
  queueManuallyExtendedRef: RefObject<boolean>;
  similarQueueSuppressedAfterClearRef: RefObject<boolean>;
  releaseRef: RefObject<DiscogsRelease | null>;
  queueRef: RefObject<PlaybackQueueItem[]>;
  playbackHistoryRef: RefObject<PlaybackQueueItem[]>;
  isPlayingRef: RefObject<boolean>;
  isPausedRef: RefObject<boolean>;
  releaseDetailIdRef: RefObject<number | undefined>;
  tracksRef: RefObject<DiscogsTrack[]>;
  lastSyncedActiveVideoIdRef: RefObject<string | null>;
  matchedActiveVideoIdRef: RefObject<string | null>;
  activeVideoIdRef: RefObject<string | null>;
  embedVideoIdRef: RefObject<string | null>;
  activeTrackPositionRef: RefObject<string | null>;
  isReleasePreviewRef: RefObject<boolean>;
  playbackSkipSurfaceRef: RefObject<PlaybackSkipSurface>;
  embedSessionRef: RefObject<PlaybackEmbedSessionState>;
}

interface UseReleasePlaybackQueueActionsParams {
  isPlaybackEmbedMounted: boolean;
  resetDockEmbedProgress: () => void;
  dispatchSession: Dispatch<PlaybackSessionAction>;
  setNowPlayingQueueItem: (item: PlaybackQueueItem | null) => void;
  setPlaybackDockTargetVideoId: (videoId: string | null) => void;
  setPlaybackTrackTitleOverride: (title: string | null) => void;
  setShouldAutoplayEmbed: (value: boolean) => void;
  setIsPlaybackEmbedMounted: (value: boolean) => void;
  setPlaybackVideoTransitionTargetId: (videoId: string | null) => void;
  setPlaybackVideoUiLoadingTargetId: (videoId: string | null) => void;
  clearPlaybackVideoUiLoading: () => void;
  resetEmbedSession: () => void;
  beginPlaybackVideoUiLoading: () => void;
  markEmbedTrackSwitchGrace: () => void;
  prepareQueueAdvancePlayback: (
    item: PlaybackQueueItem | null,
    options?: { forceEmbedReloadAfterUnavailableSkip?: boolean },
  ) => void;
  settleSameUploadQueueAdvance: (options?: {
    resetProgressForNewRelease?: boolean;
  }) => void;
  setEmbedVideoId: (videoId: string | null) => void;
  clearPlayFromGestureRetries: () => void;
  syncEmbedToVideoId: (
    videoId: string,
    options?: { forceReload?: boolean },
  ) => void;
  syncEmbedForQueueItem: (
    item: PlaybackQueueItem,
    options?: { forceReload?: boolean; forceReloadWhenSameUpload?: boolean },
  ) => string | null;
  prefetchQueueItemEmbed: (
    item: PlaybackQueueItem,
    options?: { forceReloadWhenSameUpload?: boolean },
  ) => void;
  setUpcomingQueue: (nextQueue: PlaybackQueueItem[]) => void;
  updateUpcomingQueue: (
    updater: (previousQueue: PlaybackQueueItem[]) => PlaybackQueueItem[],
  ) => void;
  maybePushCurrentToHistory: () => void;
  prependCurrentToUpcoming: () => void;
  tryAutoStartOnEmptyQueue: (start: () => void) => boolean;
  extendQueueTail: () => Promise<boolean>;
  playNextRef: RefObject<() => void>;
  extendQueueTailRef: RefObject<() => Promise<boolean>>;
  startPlaybackRef: RefObject<(params: StartPlaybackParams) => void>;
  bumpAlbumQueueRebuildNonce?: () => void;
  resetPlaybackSkipState?: () => void;
  forceEmbedReloadAfterUnavailableSkipRef?: RefObject<boolean>;
  refs: QueueActionRefs;
}

export const useReleasePlaybackQueueActions = ({
  isPlaybackEmbedMounted,
  resetDockEmbedProgress,
  dispatchSession,
  setNowPlayingQueueItem,
  setPlaybackDockTargetVideoId,
  setPlaybackTrackTitleOverride,
  setShouldAutoplayEmbed,
  setIsPlaybackEmbedMounted,
  setPlaybackVideoTransitionTargetId,
  setPlaybackVideoUiLoadingTargetId,
  clearPlaybackVideoUiLoading,
  resetEmbedSession,
  beginPlaybackVideoUiLoading,
  markEmbedTrackSwitchGrace,
  prepareQueueAdvancePlayback,
  settleSameUploadQueueAdvance,
  setEmbedVideoId,
  clearPlayFromGestureRetries,
  syncEmbedToVideoId,
  syncEmbedForQueueItem,
  prefetchQueueItemEmbed,
  setUpcomingQueue,
  updateUpcomingQueue,
  maybePushCurrentToHistory,
  prependCurrentToUpcoming,
  tryAutoStartOnEmptyQueue,
  extendQueueTail,
  playNextRef,
  extendQueueTailRef,
  startPlaybackRef,
  bumpAlbumQueueRebuildNonce,
  resetPlaybackSkipState,
  forceEmbedReloadAfterUnavailableSkipRef,
  refs,
}: UseReleasePlaybackQueueActionsParams) => {
  const {
    awaitingResumeGestureRef,
    pendingPlayFromGestureRef,
    shouldRebuildAlbumQueueRef,
    similarQueueModeRef,
    similarQueueGenerationRef,
    extendQueueWithSimilarReleasesRef,
    queueManuallyExtendedRef,
    similarQueueTailToastShownRef,
    similarQueueSuppressedAfterClearRef,
    releaseRef,
    queueRef,
    playbackHistoryRef,
    isPlayingRef,
    isPausedRef,
    releaseDetailIdRef,
    tracksRef,
    lastSyncedActiveVideoIdRef,
    matchedActiveVideoIdRef,
    activeVideoIdRef,
    embedVideoIdRef,
    activeTrackPositionRef,
    isReleasePreviewRef,
    playbackSkipSurfaceRef,
    embedSessionRef,
  } = refs;

  const resolveQueueItemPlayback = useCallback(
    (item: PlaybackQueueItem, isSameRelease: boolean): boolean => {
      const index = findQueueItemTrackResolutionIndex({
        item,
        isSameRelease,
        releaseDetailId: releaseDetailIdRef.current,
        sessionTracks: tracksRef.current,
      });

      if (index < 0) {
        return false;
      }

      dispatchSession({
        type: "RESOLVE_PENDING_TRACK",
        index,
        resumeTransport: true,
      });
      return true;
    },
    [dispatchSession, releaseDetailIdRef, tracksRef],
  );

  const applyTargetEmbedVideoId = useCallback(
    (videoId: string, options?: { forceReload?: boolean }) => {
      lastSyncedActiveVideoIdRef.current = videoId;
      if (options?.forceReload) {
        syncEmbedToVideoId(videoId, { forceReload: true });
      } else {
        syncEmbedToVideoId(videoId);
      }
      return videoId;
    },
    [lastSyncedActiveVideoIdRef, syncEmbedToVideoId],
  );

  const playQueueItem = useCallback(
    (
      item: PlaybackQueueItem,
      {
        startPaused = false,
        autoplay = true,
        forceEmbedReloadAfterUnavailableSkip = false,
        rebuildAlbumQueue = false,
        sameUploadQueueAdvance = false,
        sameUploadSettleResetProgress,
        youtubeVideoId,
      }: PlayQueueItemOptions = {},
    ) => {
      const resolvedYoutubeVideoId = resolveQueueItemPersistedYoutubeVideoId(
        item,
        youtubeVideoId,
      );

      if (autoplay && !startPaused) {
        isPausedRef.current = false;
      }

      setNowPlayingQueueItem({
        ...item,
        ...(resolvedYoutubeVideoId
          ? { youtubeVideoId: resolvedYoutubeVideoId }
          : {}),
      });

      shouldRebuildAlbumQueueRef.current = rebuildAlbumQueue;
      const priorRelease = releaseRef.current;
      const replaySameTrack = isQueueItemReplayOfActiveSession(item, {
        release: priorRelease,
        activeTrackPosition: activeTrackPositionRef.current,
        isReleasePreview: isReleasePreviewRef.current,
        activeVideoId: activeVideoIdRef.current,
      });
      const sameReleaseInstance =
        priorRelease !== null &&
        isSameReleaseInstance(priorRelease, item.release);
      const isSameRelease = replaySameTrack;
      const forceEmbedReload =
        !resolvedYoutubeVideoId &&
        (replaySameTrack || forceEmbedReloadAfterUnavailableSkip);

      setPlaybackTrackTitleOverride(
        isQueueItemTrackTitlePlaceholder(item) ? null : item.trackTitle,
      );

      const priorCommittedUploadVideoId = resolveCommittedSessionEmbedVideoId({
        matchedActiveVideoId: matchedActiveVideoIdRef.current,
        lastSyncedActiveVideoId: lastSyncedActiveVideoIdRef.current,
        embedVideoId: embedVideoIdRef.current,
      });
      const playingUploadVideoId = resolvePlayingUploadVideoId({
        lastSyncedActiveVideoId: lastSyncedActiveVideoIdRef.current,
        activeVideoId: activeVideoIdRef.current,
      });
      let didBeginPlaybackVideoUiLoading = false;
      const beginPlaybackVideoUiLoadingOnce = (
        targetVideoId: string | null,
      ) => {
        if (
          !(
            didBeginPlaybackVideoUiLoading ||
            embedSessionRef.current.videoUiLoading
          )
        ) {
          beginPlaybackVideoUiLoading();
          didBeginPlaybackVideoUiLoading = true;
        }

        if (targetVideoId) {
          setPlaybackVideoUiLoadingTargetId(targetVideoId);
        }
      };

      if (
        autoplay &&
        !startPaused &&
        sameUploadQueueAdvance &&
        resolvedYoutubeVideoId &&
        resolvedYoutubeVideoId === playingUploadVideoId
      ) {
        beginPlaybackVideoUiLoadingOnce(resolvedYoutubeVideoId);
      }

      let preparedEmbedVideoId: string | null = null;

      if (resolvedYoutubeVideoId) {
        preparedEmbedVideoId =
          sameUploadQueueAdvance &&
          resolvedYoutubeVideoId === playingUploadVideoId
            ? applyTargetEmbedVideoId(resolvedYoutubeVideoId, {
                forceReload: true,
              })
            : applyTargetEmbedVideoId(resolvedYoutubeVideoId);
      } else {
        preparedEmbedVideoId = syncEmbedForQueueItem(
          item,
          definedProps({
            forceReload: forceEmbedReload,
            forceReloadWhenSameUpload:
              sameUploadQueueAdvance && !forceEmbedReload ? true : undefined,
          }),
        );
      }

      const forceEmbedReloadForSwitch =
        forceEmbedReload ||
        (sameUploadQueueAdvance &&
          preparedEmbedVideoId !== null &&
          preparedEmbedVideoId === playingUploadVideoId);

      if (!preparedEmbedVideoId) {
        prefetchQueueItemEmbed(
          item,
          definedProps({
            forceReloadWhenSameUpload: sameUploadQueueAdvance
              ? true
              : undefined,
          }),
        );

        if (sameUploadQueueAdvance) {
          resetDockEmbedProgress();
        }
      }

      setPlaybackDockTargetVideoId(
        preparedEmbedVideoId ?? resolvedYoutubeVideoId ?? null,
      );

      releaseRef.current = item.release;

      if (autoplay && !startPaused) {
        recordTrackPlayFromQueueItem(item, preparedEmbedVideoId ?? null);
      }

      const {
        canResolveTrackIndexFromLoadedDetail,
        pendingTrackPosition: pendingTrackPositionForPlay,
      } = resolvePlayQueueItemPendingTrackPlay({
        item,
        isSameRelease,
        releaseDetailId: releaseDetailIdRef.current,
        sessionTracks: tracksRef.current,
        resolvedYoutubeVideoId: resolvedYoutubeVideoId ?? null,
      });

      dispatchSession({
        type: "PLAY_QUEUE_ITEM",
        params: {
          release: item.release,
          startPaused,
          isSameRelease,
          pendingTrackPosition: pendingTrackPositionForPlay,
          pendingPreviewVideoUri: item.previewVideoUri ?? null,
        },
      });
      isPlayingRef.current = true;

      const resolvedPlaybackOnPlay =
        !item.previewVideoUri &&
        canResolveTrackIndexFromLoadedDetail &&
        resolveQueueItemPlayback(item, isSameRelease);

      setShouldAutoplayEmbed(autoplay && !startPaused);
      awaitingResumeGestureRef.current = startPaused;
      const committedUploadVideoIdForSwitch = priorCommittedUploadVideoId;
      const matchedUploadVideoIdForLoadingUi = matchedActiveVideoIdRef.current;
      const needsPlaybackVideoSwitch = resolveNeedsPlaybackVideoSwitch({
        preparedEmbedVideoId,
        activeVideoId: committedUploadVideoIdForSwitch,
        replaySameTrack,
        forceEmbedReload: forceEmbedReloadForSwitch,
        isPlaybackEmbedMounted,
      });

      if (
        needsPlaybackVideoSwitch &&
        preparedEmbedVideoId &&
        committedUploadVideoIdForSwitch !== null
      ) {
        resetDockEmbedProgress();
      }

      const isVideoSwitchFromPriorUpload =
        matchedUploadVideoIdForLoadingUi !== null &&
        preparedEmbedVideoId !== null &&
        needsPlaybackVideoSwitch;
      const shouldShowPlaybackVideoLoading =
        preparedEmbedVideoId !== null &&
        shouldBeginPlaybackVideoUiLoading({
          hasQueueItem: true,
          preparedEmbedVideoId,
          activeVideoId: matchedUploadVideoIdForLoadingUi,
          replaySameTrack,
          forceEmbedReload: forceEmbedReloadForSwitch,
          isPlaybackEmbedMounted,
        });
      const embedPlaybackUnconfirmed = !selectEmbedPlaybackConfirmed(
        embedSessionRef.current,
      );
      pendingPlayFromGestureRef.current =
        autoplay &&
        !startPaused &&
        preparedEmbedVideoId !== null &&
        (needsPlaybackVideoSwitch ||
          !isPlaybackEmbedMounted ||
          embedPlaybackUnconfirmed);

      if (autoplay && !startPaused && shouldShowPlaybackVideoLoading) {
        if (isVideoSwitchFromPriorUpload) {
          markEmbedTrackSwitchGrace();
          setPlaybackVideoTransitionTargetId(preparedEmbedVideoId);
        }

        beginPlaybackVideoUiLoadingOnce(preparedEmbedVideoId);
      } else if (
        autoplay &&
        !startPaused &&
        preparedEmbedVideoId !== null &&
        !shouldShowPlaybackVideoLoading &&
        embedPlaybackUnconfirmed
      ) {
        beginPlaybackVideoUiLoadingOnce(preparedEmbedVideoId);
      }

      const shouldSettleSameUploadQueueAdvance =
        autoplay &&
        !startPaused &&
        preparedEmbedVideoId !== null &&
        !needsPlaybackVideoSwitch &&
        (selectEmbedPlaybackConfirmed(embedSessionRef.current) ||
          !replaySameTrack);

      if (shouldSettleSameUploadQueueAdvance) {
        settleSameUploadQueueAdvance({
          resetProgressForNewRelease:
            !replaySameTrack &&
            (sameUploadSettleResetProgress ??
              (sameUploadQueueAdvance || sameReleaseInstance)),
        });
      }

      if (startPaused) {
        clearPlayFromGestureRetries();
      }

      if (item.previewVideoUri) {
        shouldRebuildAlbumQueueRef.current = false;
        return;
      }

      if (!(isSameRelease || preparedEmbedVideoId)) {
        lastSyncedActiveVideoIdRef.current = null;
      }

      if (resolvedPlaybackOnPlay) {
        return;
      }

      if (pendingTrackPositionForPlay === null && !resolvedYoutubeVideoId) {
        dispatchSession({
          type: "SET_PENDING_TRACK_POSITION",
          position: item.trackPosition,
        });
      }
    },
    [
      applyTargetEmbedVideoId,
      awaitingResumeGestureRef,
      beginPlaybackVideoUiLoading,
      clearPlayFromGestureRetries,
      dispatchSession,
      setNowPlayingQueueItem,
      setPlaybackDockTargetVideoId,
      setPlaybackTrackTitleOverride,
      isPausedRef,
      lastSyncedActiveVideoIdRef,
      markEmbedTrackSwitchGrace,
      pendingPlayFromGestureRef,
      prefetchQueueItemEmbed,
      releaseDetailIdRef,
      releaseRef,
      resetDockEmbedProgress,
      resolveQueueItemPlayback,
      activeVideoIdRef,
      settleSameUploadQueueAdvance,
      setPlaybackVideoTransitionTargetId,
      setPlaybackVideoUiLoadingTargetId,
      setShouldAutoplayEmbed,
      shouldRebuildAlbumQueueRef,
      syncEmbedForQueueItem,
      activeTrackPositionRef.current,
      isReleasePreviewRef.current,
      isPlayingRef,
      matchedActiveVideoIdRef,
      tracksRef,
      embedVideoIdRef.current,
      embedSessionRef.current,
      isPlaybackEmbedMounted,
    ],
  );

  const playUpcomingAtIndex = useCallback(
    (index: number) => {
      playbackSkipSurfaceRef.current = "dock";
      const upcoming = queueRef.current;
      const item = upcoming[index];

      if (!item) {
        clearPlaybackVideoUiLoading();
        return;
      }

      prepareQueueAdvancePlayback(item);

      maybePushCurrentToHistory();
      setUpcomingQueue(removeQueueItemAtIndex(upcoming, index));
      playQueueItem(item, { autoplay: true, sameUploadQueueAdvance: true });
    },
    [
      maybePushCurrentToHistory,
      playQueueItem,
      playbackSkipSurfaceRef,
      prepareQueueAdvancePlayback,
      queueRef,
      setUpcomingQueue,
      clearPlaybackVideoUiLoading,
    ],
  );

  const appendManualQueueItem = useCallback(
    (item: PlaybackQueueItem) => {
      similarQueueSuppressedAfterClearRef.current = false;
      queueManuallyExtendedRef.current = true;
      shouldRebuildAlbumQueueRef.current = false;
      similarQueueModeRef.current = createSimilarQueueMode(false);
      trackPlaybackQueued(item.release.instance_id);
      updateUpcomingQueue((previousQueue) =>
        appendQueueItem(previousQueue, item),
      );
    },
    [
      queueManuallyExtendedRef,
      shouldRebuildAlbumQueueRef,
      similarQueueModeRef,
      similarQueueSuppressedAfterClearRef,
      updateUpcomingQueue,
    ],
  );

  const startPlayback = useCallback(
    ({
      release: nextRelease,
      trackPosition,
      trackTitle = trackPosition,
      artist,
      releaseTitle,
      startPaused = false,
      rebuildAlbumQueue: rebuildAlbumQueueOption,
      youtubeVideoId,
      upcomingQueue,
      startQueueItem,
      playbackSurface,
    }: StartPlaybackParams) => {
      if (playbackSurface) {
        playbackSkipSurfaceRef.current = playbackSurface;
      }

      similarQueueSuppressedAfterClearRef.current = false;
      dispatchSession({ type: "CLEAR_PREVIEW_PENDING" });

      if (upcomingQueue !== undefined) {
        resetPlaybackSkipState?.();
        clearPlaybackVideoUiLoading();
      }
      const item =
        startQueueItem ??
        createQueueItem({
          release: nextRelease,
          trackPosition,
          trackTitle,
          ...definedProps({ youtubeVideoId, artist, releaseTitle }),
        });

      const preserveQueue =
        upcomingQueue === undefined &&
        queueManuallyExtendedRef.current &&
        queueRef.current.length > 0;
      let nextQueue: PlaybackQueueItem[];
      let rebuildAlbumQueue: boolean;

      if (upcomingQueue !== undefined) {
        queueManuallyExtendedRef.current = true;
        nextQueue = upcomingQueue;
        rebuildAlbumQueue = false;
      } else if (preserveQueue) {
        const existingIndex = findQueueItemIndex(queueRef.current, item);

        if (existingIndex >= 0) {
          playUpcomingAtIndex(existingIndex);
          return;
        }

        maybePushCurrentToHistory();
        nextQueue = queueRef.current;
        rebuildAlbumQueue = false;
      } else {
        const seedManualQueue = rebuildAlbumQueueOption === false;
        queueManuallyExtendedRef.current = seedManualQueue;
        nextQueue =
          seedManualQueue && queueRef.current.length > 0
            ? queueRef.current
            : [];
        rebuildAlbumQueue = rebuildAlbumQueueOption ?? true;
      }

      shouldRebuildAlbumQueueRef.current = rebuildAlbumQueue;
      if (rebuildAlbumQueue) {
        bumpAlbumQueueRebuildNonce?.();
      }
      const shouldEnableSimilarTail =
        upcomingQueue === undefined &&
        !startPaused &&
        extendQueueWithSimilarReleasesRef.current &&
        (rebuildAlbumQueue || queueManuallyExtendedRef.current);
      similarQueueModeRef.current = createSimilarQueueMode(
        shouldEnableSimilarTail,
      );
      similarQueueGenerationRef.current += 1;
      if (upcomingQueue !== undefined) {
        similarQueueModeRef.current = createSimilarQueueMode(false);
      }
      setUpcomingQueue(nextQueue);
      writePersistedReleasePlayback({
        instanceId: String(nextRelease.instance_id),
        trackPosition,
        queue: nextQueue.map(toPersistedQueueItem),
        ...(youtubeVideoId ? { youtubeVideoId } : {}),
      });
      trackPlaybackStarted(nextRelease.instance_id);
      const replaySameTrackForStart = isQueueItemReplayOfActiveSession(item, {
        release: releaseRef.current,
        activeTrackPosition: activeTrackPositionRef.current,
        isReleasePreview: isReleasePreviewRef.current,
        activeVideoId: activeVideoIdRef.current,
      });
      playQueueItem(item, {
        autoplay: !startPaused,
        rebuildAlbumQueue,
        startPaused,
        ...(youtubeVideoId ? { youtubeVideoId } : {}),
        ...(upcomingQueue !== undefined && !replaySameTrackForStart
          ? { sameUploadSettleResetProgress: true }
          : {}),
      });
    },
    [
      activeTrackPositionRef,
      activeVideoIdRef,
      dispatchSession,
      isReleasePreviewRef,
      maybePushCurrentToHistory,
      bumpAlbumQueueRebuildNonce,
      playQueueItem,
      playUpcomingAtIndex,
      queueManuallyExtendedRef,
      queueRef,
      releaseRef,
      setUpcomingQueue,
      shouldRebuildAlbumQueueRef,
      similarQueueGenerationRef,
      similarQueueModeRef,
      similarQueueSuppressedAfterClearRef,
      extendQueueWithSimilarReleasesRef,
      clearPlaybackVideoUiLoading,
      resetPlaybackSkipState,
      playbackSkipSurfaceRef,
    ],
  );

  const startReleasePreview = useCallback(
    ({ release: nextRelease, video }: StartReleasePreviewParams) => {
      playbackSkipSurfaceRef.current = "release_preview";

      const previewVideoId = parseYoutubeVideoId(video.uri);

      resetDockEmbedProgress();
      isPausedRef.current = false;

      shouldRebuildAlbumQueueRef.current = false;
      similarQueueModeRef.current = createSimilarQueueMode(false);
      similarQueueGenerationRef.current += 1;
      dispatchSession({
        type: "START_RELEASE_PREVIEW",
        params: { release: nextRelease, video },
      });
      isPlayingRef.current = true;
      releaseRef.current = nextRelease;

      if (previewVideoId) {
        applyTargetEmbedVideoId(previewVideoId);
      }

      const needsPlaybackVideoSwitch = resolveNeedsPlaybackVideoSwitch({
        preparedEmbedVideoId: previewVideoId,
        activeVideoId: activeVideoIdRef.current,
        replaySameTrack: false,
      });
      const isVideoSwitchFromPriorUpload =
        activeVideoIdRef.current !== null &&
        previewVideoId !== null &&
        needsPlaybackVideoSwitch;

      if (isVideoSwitchFromPriorUpload) {
        markEmbedTrackSwitchGrace();
        beginPlaybackVideoUiLoading();
        setPlaybackVideoUiLoadingTargetId(previewVideoId);
        setPlaybackVideoTransitionTargetId(previewVideoId);
      }

      setShouldAutoplayEmbed(true);
      awaitingResumeGestureRef.current = false;
      pendingPlayFromGestureRef.current = true;
      trackPlaybackStarted(nextRelease.instance_id);
      const previewItem = createPreviewQueueItem({
        release: nextRelease,
        video,
      });
      setNowPlayingQueueItem(previewItem);
      setPlaybackDockTargetVideoId(previewVideoId);
      recordTrackPlayFromQueueItem(previewItem, previewVideoId);
    },
    [
      activeVideoIdRef,
      applyTargetEmbedVideoId,
      awaitingResumeGestureRef,
      beginPlaybackVideoUiLoading,
      dispatchSession,
      isPausedRef,
      markEmbedTrackSwitchGrace,
      pendingPlayFromGestureRef,
      releaseRef,
      setPlaybackVideoTransitionTargetId,
      setPlaybackVideoUiLoadingTargetId,
      setShouldAutoplayEmbed,
      shouldRebuildAlbumQueueRef,
      similarQueueGenerationRef,
      similarQueueModeRef,
      isPlayingRef,
      setNowPlayingQueueItem,
      setPlaybackDockTargetVideoId,
      resetDockEmbedProgress,
      playbackSkipSurfaceRef,
    ],
  );

  const addToQueue = useCallback(
    ({
      release: nextRelease,
      trackPosition,
      trackTitle,
      youtubeVideoId,
      artist,
      releaseTitle,
    }: AddToQueueParams) => {
      if (
        tryAutoStartOnEmptyQueue(() => {
          startPlayback({
            release: nextRelease,
            trackPosition,
            trackTitle,
            rebuildAlbumQueue: false,
            playbackSurface: "collection",
            ...(youtubeVideoId ? { youtubeVideoId } : {}),
          });
        })
      ) {
        return;
      }

      appendManualQueueItem(
        createQueueItem({
          release: nextRelease,
          trackPosition,
          trackTitle,
          ...definedProps({ youtubeVideoId, artist, releaseTitle }),
        }),
      );
    },
    [appendManualQueueItem, startPlayback, tryAutoStartOnEmptyQueue],
  );

  const addPreviewToQueue = useCallback(
    ({ release: nextRelease, video }: AddPreviewToQueueParams) => {
      if (
        tryAutoStartOnEmptyQueue(() => {
          startReleasePreview({ release: nextRelease, video });
        })
      ) {
        return;
      }

      appendManualQueueItem(
        createPreviewQueueItem({ release: nextRelease, video }),
      );
    },
    [appendManualQueueItem, startReleasePreview, tryAutoStartOnEmptyQueue],
  );

  const playQueueAtIndex = useCallback(
    (index: number) => {
      playUpcomingAtIndex(index);
    },
    [playUpcomingAtIndex],
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      const upcoming = queueRef.current;
      const removed = upcoming[index];

      if (removed) {
        suppressSimilarQueueTailIfNeeded(
          [removed],
          similarQueueSuppressedAfterClearRef,
          similarQueueModeRef,
          similarQueueGenerationRef,
        );
      }

      setUpcomingQueue(removeQueueItemAtIndex(upcoming, index));
    },
    [
      queueRef,
      setUpcomingQueue,
      similarQueueGenerationRef,
      similarQueueModeRef,
      similarQueueSuppressedAfterClearRef,
    ],
  );

  const removeAlbumTracksFromQueue = useCallback(
    ({ release, trackPositions }: RemoveAlbumTracksFromQueueParams) => {
      const instanceId = String(release.instance_id);
      const positionSet = new Set(trackPositions);

      updateUpcomingQueue((previousQueue) => {
        const removedItems: PlaybackQueueItem[] = [];
        const nextQueue = previousQueue.filter((item) => {
          if (!isReleaseAlbumTrackQueueItem(item, instanceId, positionSet)) {
            return true;
          }

          removedItems.push(item);
          return false;
        });

        suppressSimilarQueueTailIfNeeded(
          removedItems,
          similarQueueSuppressedAfterClearRef,
          similarQueueModeRef,
          similarQueueGenerationRef,
        );

        return nextQueue;
      });
    },
    [
      similarQueueGenerationRef,
      similarQueueModeRef,
      similarQueueSuppressedAfterClearRef,
      updateUpcomingQueue,
    ],
  );

  const reorderQueue = useCallback(
    (fromIndex: number, toIndex: number) => {
      const nextQueue = reorderQueueItems(queueRef.current, fromIndex, toIndex);

      if (nextQueue === queueRef.current) {
        return;
      }

      queueManuallyExtendedRef.current = true;
      shouldRebuildAlbumQueueRef.current = false;
      setUpcomingQueue(nextQueue);
    },
    [
      queueManuallyExtendedRef,
      queueRef,
      setUpcomingQueue,
      shouldRebuildAlbumQueueRef,
    ],
  );

  const replaceUpcomingQueue = useCallback(
    (nextQueue: PlaybackQueueItem[]) => {
      similarQueueSuppressedAfterClearRef.current = false;
      queueManuallyExtendedRef.current = nextQueue.length > 0;
      similarQueueModeRef.current = createSimilarQueueMode(false);
      setUpcomingQueue(nextQueue);
    },
    [
      queueManuallyExtendedRef,
      setUpcomingQueue,
      similarQueueModeRef,
      similarQueueSuppressedAfterClearRef,
    ],
  );

  const stopPlayback = useCallback(
    ({ resetSkipLogToast = true }: { resetSkipLogToast?: boolean } = {}) => {
      resetUserTrackRecordingSession();
      setNowPlayingQueueItem(null);
      setPlaybackDockTargetVideoId(null);
      setPlaybackTrackTitleOverride(null);
      if (resetSkipLogToast) {
        resetPlaybackSkipLogToast();
      }
      resetPlaybackSkipState?.();
      pendingPlayFromGestureRef.current = false;
      clearPlayFromGestureRetries();
      shouldRebuildAlbumQueueRef.current = false;
      similarQueueModeRef.current = createSimilarQueueMode(false);
      similarQueueGenerationRef.current += 1;
      similarQueueTailToastShownRef.current = false;
      queueManuallyExtendedRef.current = false;
      similarQueueSuppressedAfterClearRef.current = false;
      isPlayingRef.current = false;
      dispatchSession({ type: "STOP" });
      setShouldAutoplayEmbed(false);
      setIsPlaybackEmbedMounted(false);
      setPlaybackVideoTransitionTargetId(null);
      resetEmbedSession();
      setEmbedVideoId(null);
      embedVideoIdRef.current = null;
      lastSyncedActiveVideoIdRef.current = null;
      clearPersistedReleasePlayback();
      resetDockEmbedProgress();
    },
    [
      clearPlayFromGestureRetries,
      dispatchSession,
      setPlaybackTrackTitleOverride,
      resetEmbedSession,
      resetDockEmbedProgress,
      embedVideoIdRef,
      isPlayingRef,
      lastSyncedActiveVideoIdRef,
      pendingPlayFromGestureRef,
      queueManuallyExtendedRef,
      similarQueueSuppressedAfterClearRef,
      setEmbedVideoId,
      setIsPlaybackEmbedMounted,
      setPlaybackVideoTransitionTargetId,
      setShouldAutoplayEmbed,
      shouldRebuildAlbumQueueRef,
      similarQueueGenerationRef,
      similarQueueModeRef,
      similarQueueTailToastShownRef,
      resetPlaybackSkipState,
      setNowPlayingQueueItem,
      setPlaybackDockTargetVideoId,
    ],
  );

  const playNext = useCallback(() => {
    playbackSkipSurfaceRef.current = "dock";
    const forceEmbedReloadAfterUnavailableSkip =
      forceEmbedReloadAfterUnavailableSkipRef?.current ?? false;

    if (
      forceEmbedReloadAfterUnavailableSkip &&
      forceEmbedReloadAfterUnavailableSkipRef
    ) {
      forceEmbedReloadAfterUnavailableSkipRef.current = false;
    }

    const item = queueRef.current[0] ?? null;

    prepareQueueAdvancePlayback(item, {
      forceEmbedReloadAfterUnavailableSkip,
    });

    if (!item) {
      void extendQueueTail().then((extended) => {
        if (extended && queueRef.current[0]) {
          playNextRef.current();
          return;
        }

        stopPlayback({ resetSkipLogToast: false });
      });
      return;
    }

    maybePushCurrentToHistory();
    setUpcomingQueue(queueRef.current.slice(1));
    playQueueItem(item, {
      autoplay: true,
      forceEmbedReloadAfterUnavailableSkip,
      sameUploadQueueAdvance: true,
    });
  }, [
    extendQueueTail,
    forceEmbedReloadAfterUnavailableSkipRef,
    maybePushCurrentToHistory,
    playbackSkipSurfaceRef,
    playNextRef,
    playQueueItem,
    prepareQueueAdvancePlayback,
    queueRef,
    setUpcomingQueue,
    stopPlayback,
  ]);

  const playPrevious = useCallback(() => {
    playbackSkipSurfaceRef.current = "dock";
    const previousItem = playbackHistoryRef.current.at(-1);

    prepareQueueAdvancePlayback(previousItem ?? null);

    if (!previousItem) {
      clearPlaybackVideoUiLoading();
      return;
    }

    if (isPlayingRef.current) {
      prependCurrentToUpcoming();
    }

    const nextHistory = playbackHistoryRef.current.slice(0, -1);
    dispatchSession({ type: "SET_HISTORY", history: nextHistory });
    playQueueItem(previousItem, {
      autoplay: true,
      rebuildAlbumQueue: false,
      sameUploadQueueAdvance: true,
    });
  }, [
    clearPlaybackVideoUiLoading,
    dispatchSession,
    isPlayingRef,
    playbackHistoryRef,
    playbackSkipSurfaceRef,
    playQueueItem,
    prepareQueueAdvancePlayback,
    prependCurrentToUpcoming,
  ]);

  playNextRef.current = playNext;
  extendQueueTailRef.current = extendQueueTail;
  startPlaybackRef.current = startPlayback;

  const clearQueue = useCallback(() => {
    similarQueueSuppressedAfterClearRef.current = true;
    similarQueueModeRef.current = createSimilarQueueMode(false);
    similarQueueGenerationRef.current += 1;
    shouldRebuildAlbumQueueRef.current = false;
    queueManuallyExtendedRef.current = false;
    setUpcomingQueue([]);
  }, [
    queueManuallyExtendedRef,
    setUpcomingQueue,
    shouldRebuildAlbumQueueRef,
    similarQueueGenerationRef,
    similarQueueModeRef,
    similarQueueSuppressedAfterClearRef,
  ]);

  return {
    startPlayback,
    startReleasePreview,
    addToQueue,
    addPreviewToQueue,
    playQueueAtIndex,
    removeFromQueue,
    removeAlbumTracksFromQueue,
    reorderQueue,
    replaceUpcomingQueue,
    playNext,
    playPrevious,
    stopPlayback,
    clearQueue,
  };
};
