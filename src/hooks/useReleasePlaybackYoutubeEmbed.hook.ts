"use client";

import type { QueryClient } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import {
  type Dispatch,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { isPublicShareRoute } from "src/constants/protectedRoutes";
import { discogsReleaseQueryOptions } from "src/hooks/queries/useDiscogsReleaseQuery";
import { useReleasePlaybackPlayFromGesture } from "src/hooks/useReleasePlaybackPlayFromGesture.hook";
import type { DiscogsTrack, DiscogsVideo } from "src/types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import { definedProps } from "src/utils/definedProps";
import { markPersistentYoutubeIframeImperativeLoadDispatched } from "src/utils/persistentYoutubeIframeImperativeLoadMark";
import {
  beginPlaybackDockVolumeForVideo,
  commitPlaybackDockVolumeOnPlayerEvent,
  restorePlaybackDockVolumeWhenEmbedAudible,
} from "src/utils/playbackDockVolumeReapply";
import { PLAYBACK_EMBED_PROGRESS_THROTTLE_MS } from "src/utils/playbackEmbedProgress";
import {
  EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
  PLAYBACK_EMBED_AUDIBLE_SYNC_POLL_MS,
  type PlaybackEmbedSessionState,
  resolveLastInfoDeliveryCurrentTimeAfterInfo,
  selectEmbedPlaybackConfirmed,
  selectEmbedWatchdogVideoId,
  selectShouldAttemptPlayFromGestureDuringHiddenPoll,
  selectShouldRunHiddenTabPlayerStatePoll,
  selectShouldRunVisibleTabAudibleSyncPoll,
  selectShouldRunVisibleTabPlaybackProgressSyncPoll,
} from "src/utils/playbackEmbedSession";
import {
  getQueueItemKey,
  resolveQueueItemYoutubeVideoId,
} from "src/utils/playbackQueue";
import type { PlaybackSessionAction } from "src/utils/playbackSessionState";
import { shouldHoldConfirmedEmbedDuringSimilarQueueFetch } from "src/utils/playbackSimilarQueueEmbedGuard";
import {
  loadAndPlayYoutubeVideo,
  refreshYoutubeEmbedPlayerLayout,
  syncYoutubeEmbedPlaybackProgress,
} from "src/utils/postYoutubePlayerCommand";
import { isSameReleaseInstance, parseReleaseId } from "src/utils/releaseNotes";
import {
  flattenTracklist,
  postYoutubePlayerCommand,
} from "src/utils/releasePlayback";
import { resolvePlayingUploadVideoId } from "src/utils/releasePlaybackActivePresentation";
import {
  resolveAudibleEmbedConfirmTransport,
  tryAllowAudibleEmbedPlaybackConfirm,
} from "src/utils/releasePlaybackEmbedConfirm";
import {
  shouldDeferProviderEmbedImperativeSync,
  shouldKickEmbedPlaybackOnInitialIframeRegister,
  shouldPersistentIframeOwnEmbedLoad,
} from "src/utils/releasePlaybackEmbedLoadOwnership";
import {
  isWithinEmbedTrackSwitchGrace,
  nextEmbedTrackSwitchGraceUntil,
  shouldNotifyEmbedPlaybackEnded,
} from "src/utils/releasePlaybackEmbedTiming";
import { shouldIgnoreYoutubeEmbedErrorDuringTrackSwitchGrace } from "src/utils/releasePlaybackHiddenTabTransport";
import { applyYoutubeEmbedPlayerStateChange } from "src/utils/releasePlaybackYoutubeEmbedPlayerState";
import { resolveQueueItemEmbedTracksVideos } from "src/utils/resolveQueueItemEmbedTracksVideos";
import { creditTrackListenOnEmbedEndedForActiveItem } from "src/utils/userTrackRecording";

const subscribeDocumentVisibility = (onStoreChange: () => void) => {
  document.addEventListener("visibilitychange", onStoreChange);

  return () => {
    document.removeEventListener("visibilitychange", onStoreChange);
  };
};

const getDocumentHidden = (): boolean => document.visibilityState === "hidden";

const getDocumentHiddenServerSnapshot = (): boolean => false;

import {
  classifyPlaybackYoutubeEmbedIframeMessage,
  resolveYoutubeEmbedIframeMessagePlayerState,
  shouldRequestYoutubeEmbedProgressResync,
} from "src/utils/playbackYoutubeEmbedIframeMessage";
import {
  EMBED_PLAYBACK_ENDED_DEBOUNCE_MS,
  EMBED_TRACK_SWITCH_PAUSE_GRACE_MS,
  enableYoutubeIframeListening,
  HIDDEN_TAB_YOUTUBE_PLAYER_STATE_POLL_MS,
  isYoutubeEmbedAtOrPastEnd,
  isYoutubeEmbedOrigin,
  YOUTUBE_PLAYER_STATE_PLAYING,
  type YoutubeInfoDelivery,
} from "src/utils/youtubeIframeEvents";

export interface ReleasePlaybackYoutubeEmbedRefs {
  playbackIframeRef: RefObject<HTMLIFrameElement | null>;
  embedVideoIdRef: RefObject<string | null>;
  lastSyncedActiveVideoIdRef: RefObject<string | null>;
  isPlayingRef: RefObject<boolean>;
  isPausedRef: RefObject<boolean>;
  activeVideoIdRef: RefObject<string | null>;
  matchedActiveVideoIdRef: RefObject<string | null>;
  isPlaybackVideoUiLoadingRef: RefObject<boolean>;
  pendingPlayFromGestureRef: RefObject<boolean>;
  playbackVideoTransitionTargetIdRef: RefObject<string | null>;
  playbackVideoUiLoadingTargetVideoIdRef: RefObject<string | null>;
  playbackVideoUiLoadingEmbedLoadStartedAtMsRef: RefObject<number | null>;
  playbackVideoUiLoadingCycleStartedAtMsRef: RefObject<number | null>;
  playbackEmbedLoadStartedAtMsRef: RefObject<number | null>;
  embedSessionRef: RefObject<PlaybackEmbedSessionState>;
  similarQueueFetchInFlightRef: RefObject<boolean>;
  playFromGestureRetryTimeoutsRef: RefObject<number[]>;
  lastInfoDeliveryCurrentTimeRef: RefObject<number | undefined>;
  lastYoutubeEmbedPlayerStateRef: RefObject<number | undefined>;
  releaseRef: RefObject<import("src/types").DiscogsRelease | null>;
  tracksRef: RefObject<DiscogsTrack[]>;
  videosRef: RefObject<DiscogsVideo[]>;
}

interface UseReleasePlaybackYoutubeEmbedParams {
  queryClient: QueryClient;
  dispatchSession: Dispatch<PlaybackSessionAction>;
  refs: ReleasePlaybackYoutubeEmbedRefs;
  isPlaying: boolean;
  isPaused: boolean;
  isPlaybackReady: boolean;
  isPlaybackEmbedMounted: boolean;
  isPlaybackVideoUiLoading: boolean;
  activeVideoId: string | null;
  matchedActiveVideoId: string | null;
  pendingTrackPosition: string | null;
  pendingPreviewVideoUri: string | null;
  releaseId: number | null;
  releaseDetailId: number | undefined;
  setEmbedVideoId: (videoId: string | null) => void;
  setShouldAutoplayEmbed: (value: boolean) => void;
  setIsPlaybackEmbedMounted: (value: boolean) => void;
  clearPlaybackVideoUiLoading: () => void;
  beginPlaybackVideoUiLoading: () => void;
  setPlaybackVideoUiLoadingTargetId: (videoId: string | null) => void;
  onPlaybackEnded: () => void;
  onYoutubeEmbedPlaybackError?: (errorCode: number) => void;
  onEmbedPlaybackConfirmed?: () => void;
  onYoutubeEmbedPlayerReady?: () => void;
  onEmbedTransportPaused?: () => void;
  onImperativeEmbedLoadStarted?: () => void;
  onEmbedInfoDelivery?: (info: YoutubeInfoDelivery) => void;
  userYoutubeOverridesRef: RefObject<Map<string, string>>;
}

export const useReleasePlaybackYoutubeEmbed = ({
  queryClient,
  dispatchSession,
  refs,
  isPlaying,
  isPaused,
  isPlaybackReady,
  isPlaybackEmbedMounted,
  isPlaybackVideoUiLoading,
  activeVideoId,
  matchedActiveVideoId,
  pendingTrackPosition,
  pendingPreviewVideoUri,
  releaseId,
  releaseDetailId,
  setEmbedVideoId,
  setShouldAutoplayEmbed,
  setIsPlaybackEmbedMounted,
  clearPlaybackVideoUiLoading,
  beginPlaybackVideoUiLoading,
  setPlaybackVideoUiLoadingTargetId,
  onPlaybackEnded,
  onYoutubeEmbedPlaybackError,
  onEmbedPlaybackConfirmed,
  onYoutubeEmbedPlayerReady,
  onEmbedTransportPaused,
  onImperativeEmbedLoadStarted,
  onEmbedInfoDelivery,
  userYoutubeOverridesRef,
}: UseReleasePlaybackYoutubeEmbedParams) => {
  const {
    playbackIframeRef,
    embedVideoIdRef,
    lastSyncedActiveVideoIdRef,
    isPlayingRef,
    isPausedRef,
    activeVideoIdRef,
    matchedActiveVideoIdRef,
    isPlaybackVideoUiLoadingRef,
    pendingPlayFromGestureRef,
    playbackVideoTransitionTargetIdRef,
    playbackVideoUiLoadingTargetVideoIdRef,
    playbackVideoUiLoadingEmbedLoadStartedAtMsRef,
    playbackVideoUiLoadingCycleStartedAtMsRef,
    playbackEmbedLoadStartedAtMsRef,
    embedSessionRef,
    similarQueueFetchInFlightRef,
    playFromGestureRetryTimeoutsRef,
    lastInfoDeliveryCurrentTimeRef,
    lastYoutubeEmbedPlayerStateRef,
    releaseRef,
    tracksRef,
    videosRef,
  } = refs;
  const pathname = usePathname();
  const publicShare =
    typeof pathname === "string" && isPublicShareRoute(pathname);

  const documentHidden = useSyncExternalStore(
    subscribeDocumentVisibility,
    getDocumentHidden,
    getDocumentHiddenServerSnapshot,
  );

  const embedTrackSwitchGraceUntilRef = useRef(0);
  const embedLoadStateSyncTimeoutRef = useRef<number | null>(null);
  const embedProgressResyncTimeoutRef = useRef<number | null>(null);
  const lastEmbedPlaybackEndedAtRef = useRef(0);

  const notifyEmbedPlaybackEnded = useCallback(() => {
    const now = Date.now();

    if (
      playbackVideoTransitionTargetIdRef.current !== null &&
      isWithinEmbedTrackSwitchGrace(embedTrackSwitchGraceUntilRef.current, now)
    ) {
      return;
    }

    if (
      !shouldNotifyEmbedPlaybackEnded({
        lastEndedAtMs: lastEmbedPlaybackEndedAtRef.current,
        nowMs: now,
        debounceMs: EMBED_PLAYBACK_ENDED_DEBOUNCE_MS,
      })
    ) {
      return;
    }

    lastEmbedPlaybackEndedAtRef.current = now;
    creditTrackListenOnEmbedEndedForActiveItem();
    onPlaybackEnded();
  }, [onPlaybackEnded, playbackVideoTransitionTargetIdRef]);

  const markEmbedTrackSwitchGrace = useCallback(() => {
    embedTrackSwitchGraceUntilRef.current = nextEmbedTrackSwitchGraceUntil({
      nowMs: Date.now(),
      graceMs: EMBED_TRACK_SWITCH_PAUSE_GRACE_MS,
    });
  }, []);

  const isWithinTrackSwitchGrace = useCallback(() => {
    return isWithinEmbedTrackSwitchGrace(
      embedTrackSwitchGraceUntilRef.current,
      Date.now(),
    );
  }, []);

  const completeEmbedPlaybackHandshake = useCallback(() => {
    pendingPlayFromGestureRef.current = false;
    embedTrackSwitchGraceUntilRef.current = 0;
    onEmbedPlaybackConfirmed?.();
  }, [onEmbedPlaybackConfirmed, pendingPlayFromGestureRef]);

  const tryConfirmAudibleEmbedPlayback = useCallback(
    ({
      playerState,
      infoDeliveryCurrentTime,
      previousInfoDeliveryCurrentTime,
    }: {
      playerState?: number;
      infoDeliveryCurrentTime?: number;
      previousInfoDeliveryCurrentTime?: number;
    }) => {
      const { playbackIntentActive, transportSessionActive } =
        resolveAudibleEmbedConfirmTransport({
          isPlaying,
          isPlayingRefValue: isPlayingRef.current,
          isPaused: isPausedRef.current,
          pendingPlayFromGesture: pendingPlayFromGestureRef.current,
          awaitingResumeGesture: false,
        });

      if (!playbackIntentActive) {
        return false;
      }

      if (selectEmbedPlaybackConfirmed(embedSessionRef.current)) {
        const laterConfirmedPlayingTick =
          playerState === YOUTUBE_PLAYER_STATE_PLAYING ||
          (playerState === undefined && infoDeliveryCurrentTime !== undefined);

        if (laterConfirmedPlayingTick) {
          pendingPlayFromGestureRef.current = false;
          embedTrackSwitchGraceUntilRef.current = 0;
        }

        return laterConfirmedPlayingTick;
      }

      if (
        !tryAllowAudibleEmbedPlaybackConfirm({
          imperativeEmbedLoadStartedAtMs:
            playbackVideoUiLoadingEmbedLoadStartedAtMsRef.current,
          videoUiLoadingCycleStartedAtMs:
            playbackVideoUiLoadingCycleStartedAtMsRef.current,
          embedLoadStartedAtMs: playbackEmbedLoadStartedAtMsRef.current,
          nowMs: Date.now(),
          transportSessionActive,
          transportPaused: isPausedRef.current,
          isPlaybackVideoUiLoading: isPlaybackVideoUiLoadingRef.current,
          loadingTargetVideoId: playbackVideoUiLoadingTargetVideoIdRef.current,
          activeVideoId: activeVideoIdRef.current,
          matchedActiveVideoId: matchedActiveVideoIdRef.current,
          embedVideoId: embedVideoIdRef.current,
          transitionTargetVideoId: playbackVideoTransitionTargetIdRef.current,
          watchdogVideoId: selectEmbedWatchdogVideoId(embedSessionRef.current),
          audibleSignal: definedProps({
            playerState,
            infoDeliveryCurrentTime,
            previousInfoDeliveryCurrentTime,
          }),
          ...definedProps({
            lastInfoDeliveryCurrentTime: lastInfoDeliveryCurrentTimeRef.current,
          }),
        })
      ) {
        return false;
      }

      if (isPlaybackVideoUiLoadingRef.current) {
        clearPlaybackVideoUiLoading();
      }

      completeEmbedPlaybackHandshake();
      restorePlaybackDockVolumeWhenEmbedAudible(
        embedVideoIdRef.current ?? matchedActiveVideoIdRef.current,
      );
      refreshYoutubeEmbedPlayerLayout({ iframe: playbackIframeRef.current });
      syncYoutubeEmbedPlaybackProgress(playbackIframeRef.current);
      if (
        infoDeliveryCurrentTime === undefined &&
        playerState === YOUTUBE_PLAYER_STATE_PLAYING
      ) {
        const resyncProgress = () => {
          syncYoutubeEmbedPlaybackProgress(playbackIframeRef.current);
        };
        window.setTimeout(resyncProgress, 50);
        window.setTimeout(resyncProgress, 200);
        window.setTimeout(resyncProgress, 500);
      }
      return true;
    },
    [
      activeVideoIdRef,
      matchedActiveVideoIdRef,
      clearPlaybackVideoUiLoading,
      completeEmbedPlaybackHandshake,
      embedSessionRef,
      embedVideoIdRef,
      isPausedRef,
      isPlaybackVideoUiLoadingRef,
      isPlaying,
      isPlayingRef,
      lastInfoDeliveryCurrentTimeRef,
      playbackEmbedLoadStartedAtMsRef,
      pendingPlayFromGestureRef,
      playbackIframeRef,
      playbackVideoTransitionTargetIdRef,
      playbackVideoUiLoadingCycleStartedAtMsRef,
      playbackVideoUiLoadingEmbedLoadStartedAtMsRef,
      playbackVideoUiLoadingTargetVideoIdRef,
    ],
  );

  const {
    attemptPlayFromGesture,
    clearPlayFromGestureRetries,
    schedulePlayFromGestureAttempts,
  } = useReleasePlaybackPlayFromGesture({
    isPausedRef,
    pendingPlayFromGestureRef,
    playbackIframeRef,
    playFromGestureRetryTimeoutsRef,
  });

  const refreshEmbedPlayerLayout = useCallback(() => {
    refreshYoutubeEmbedPlayerLayout({ iframe: playbackIframeRef.current });
  }, [playbackIframeRef]);

  const syncEmbedPlaybackState = useCallback(() => {
    syncYoutubeEmbedPlaybackProgress(playbackIframeRef.current);
  }, [playbackIframeRef]);

  const clearEmbedProgressResyncTimeout = useCallback(() => {
    if (embedProgressResyncTimeoutRef.current === null) {
      return;
    }

    window.clearTimeout(embedProgressResyncTimeoutRef.current);
    embedProgressResyncTimeoutRef.current = null;
  }, []);

  const scheduleEmbedProgressResync = useCallback(() => {
    if (embedProgressResyncTimeoutRef.current !== null) {
      return;
    }

    embedProgressResyncTimeoutRef.current = window.setTimeout(() => {
      embedProgressResyncTimeoutRef.current = null;
      syncEmbedPlaybackState();
    }, 50);
  }, [syncEmbedPlaybackState]);

  const recoverPlaybackAfterTabVisible = useCallback(() => {
    refreshEmbedPlayerLayout();
    syncEmbedPlaybackState();

    if (!isPausedRef.current) {
      schedulePlayFromGestureAttempts();
    }

    window.setTimeout(() => {
      refreshEmbedPlayerLayout();
      syncEmbedPlaybackState();
    }, 200);
  }, [
    isPausedRef,
    refreshEmbedPlayerLayout,
    schedulePlayFromGestureAttempts,
    syncEmbedPlaybackState,
  ]);

  const clearEmbedLoadStateSyncTimeout = useCallback(() => {
    if (embedLoadStateSyncTimeoutRef.current === null) {
      return;
    }

    window.clearTimeout(embedLoadStateSyncTimeoutRef.current);
    embedLoadStateSyncTimeoutRef.current = null;
  }, []);

  const notifyImperativeEmbedLoadStarted = useCallback(() => {
    markEmbedTrackSwitchGrace();
    lastInfoDeliveryCurrentTimeRef.current = undefined;
    lastYoutubeEmbedPlayerStateRef.current = undefined;
    onImperativeEmbedLoadStarted?.();
    schedulePlayFromGestureAttempts();
    clearEmbedLoadStateSyncTimeout();
    embedLoadStateSyncTimeoutRef.current = window.setTimeout(() => {
      embedLoadStateSyncTimeoutRef.current = null;
      syncEmbedPlaybackState();
    }, EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
  }, [
    clearEmbedLoadStateSyncTimeout,
    lastInfoDeliveryCurrentTimeRef,
    lastYoutubeEmbedPlayerStateRef,
    markEmbedTrackSwitchGrace,
    onImperativeEmbedLoadStarted,
    schedulePlayFromGestureAttempts,
    syncEmbedPlaybackState,
  ]);

  const syncEmbedToVideoId = useCallback(
    (videoId: string, options?: { forceReload?: boolean }) => {
      const isSameVideo = embedVideoIdRef.current === videoId;
      embedVideoIdRef.current = videoId;
      setEmbedVideoId(videoId);

      if (isPausedRef.current) {
        return;
      }

      if (isSameVideo && !options?.forceReload) {
        const embedLoadOwnedByPersistentIframe =
          shouldPersistentIframeOwnEmbedLoad({
            isPlaybackEmbedMounted,
            hasRegisteredPlaybackIframe: playbackIframeRef.current !== null,
          });

        if (embedLoadOwnedByPersistentIframe) {
          const embedConfirmed = selectEmbedPlaybackConfirmed(
            embedSessionRef.current,
          );

          if (!embedConfirmed) {
            pendingPlayFromGestureRef.current = true;
            markEmbedTrackSwitchGrace();
            syncEmbedPlaybackState();
          } else {
            pendingPlayFromGestureRef.current = false;
            if (!isPausedRef.current) {
              markEmbedTrackSwitchGrace();
            }
          }
        }

        return;
      }

      markEmbedTrackSwitchGrace();

      if (
        shouldDeferProviderEmbedImperativeSync({
          playbackIframe: playbackIframeRef.current,
        })
      ) {
        return;
      }

      if (
        shouldPersistentIframeOwnEmbedLoad({
          isPlaybackEmbedMounted,
          hasRegisteredPlaybackIframe: playbackIframeRef.current !== null,
        }) &&
        !options?.forceReload
      ) {
        beginPlaybackDockVolumeForVideo(videoId);
        return;
      }

      beginPlaybackDockVolumeForVideo(videoId);
      pendingPlayFromGestureRef.current = true;
      if (options?.forceReload) {
        if (!isPlaybackVideoUiLoadingRef.current) {
          beginPlaybackVideoUiLoading();
          setPlaybackVideoUiLoadingTargetId(videoId);
        }

        notifyImperativeEmbedLoadStarted();
      }
      loadAndPlayYoutubeVideo({
        iframe: playbackIframeRef.current,
        videoId,
      });
      schedulePlayFromGestureAttempts();
    },
    [
      embedSessionRef,
      embedVideoIdRef,
      isPausedRef,
      isPlaybackEmbedMounted,
      pendingPlayFromGestureRef,
      playbackIframeRef,
      beginPlaybackVideoUiLoading,
      isPlaybackVideoUiLoadingRef,
      markEmbedTrackSwitchGrace,
      notifyImperativeEmbedLoadStarted,
      schedulePlayFromGestureAttempts,
      setEmbedVideoId,
      setPlaybackVideoUiLoadingTargetId,
      syncEmbedPlaybackState,
    ],
  );

  const resolveQueueItemEmbedVideoId = useCallback(
    (item: PlaybackQueueItem): string | null => {
      const itemReleaseId = parseReleaseId(item.release);

      if (itemReleaseId === null) {
        return null;
      }

      const cached = queryClient.getQueryData(
        discogsReleaseQueryOptions(String(itemReleaseId), { publicShare })
          .queryKey,
      );

      if (
        !(isSameReleaseInstance(releaseRef.current, item.release) || cached)
      ) {
        return null;
      }

      const { tracks, videos } = resolveQueueItemEmbedTracksVideos({
        item,
        currentRelease: releaseRef.current,
        currentTracks: tracksRef.current,
        currentVideos: videosRef.current,
        cachedReleaseDetail: cached,
      });

      const userYoutubeIdOverride =
        userYoutubeOverridesRef.current.get(getQueueItemKey(item)) ?? null;

      return resolveQueueItemYoutubeVideoId({
        item,
        tracks,
        videos,
        userYoutubeIdOverride,
      });
    },
    [
      publicShare,
      queryClient,
      releaseRef,
      tracksRef,
      userYoutubeOverridesRef,
      videosRef,
    ],
  );

  const syncEmbedForQueueItem = useCallback(
    (
      item: PlaybackQueueItem,
      options?: { forceReload?: boolean; forceReloadWhenSameUpload?: boolean },
    ) => {
      const videoId = resolveQueueItemEmbedVideoId(item);

      if (!videoId) {
        return null;
      }

      const playingUploadVideoId = resolvePlayingUploadVideoId({
        lastSyncedActiveVideoId: lastSyncedActiveVideoIdRef.current,
        activeVideoId: activeVideoIdRef.current,
      });
      lastSyncedActiveVideoIdRef.current = videoId;
      const forceReload =
        options?.forceReload === true ||
        (options?.forceReloadWhenSameUpload === true &&
          playingUploadVideoId === videoId);

      syncEmbedToVideoId(
        videoId,
        forceReload ? { forceReload: true } : undefined,
      );
      return videoId;
    },
    [
      activeVideoIdRef,
      lastSyncedActiveVideoIdRef,
      resolveQueueItemEmbedVideoId,
      syncEmbedToVideoId,
    ],
  );

  const prefetchQueueItemEmbed = useCallback(
    (
      item: PlaybackQueueItem,
      options?: { forceReloadWhenSameUpload?: boolean },
    ) => {
      const itemReleaseId = parseReleaseId(item.release);

      if (itemReleaseId === null) {
        return;
      }

      void queryClient
        .fetchQuery(
          discogsReleaseQueryOptions(String(itemReleaseId), { publicShare }),
        )
        .then((detail) => {
          if (!isSameReleaseInstance(releaseRef.current, item.release)) {
            return;
          }

          const userYoutubeIdOverride =
            userYoutubeOverridesRef.current.get(getQueueItemKey(item)) ?? null;

          const videoId = resolveQueueItemYoutubeVideoId({
            item,
            tracks: flattenTracklist(detail.tracklist ?? []),
            videos: detail.videos ?? [],
            userYoutubeIdOverride,
          });

          if (!videoId) {
            return;
          }

          const playingUploadVideoId = resolvePlayingUploadVideoId({
            lastSyncedActiveVideoId: lastSyncedActiveVideoIdRef.current,
            activeVideoId: activeVideoIdRef.current,
          });
          const shouldForceReloadSameUpload =
            options?.forceReloadWhenSameUpload === true &&
            (playingUploadVideoId === videoId ||
              embedVideoIdRef.current === videoId);

          if (shouldForceReloadSameUpload) {
            lastSyncedActiveVideoIdRef.current = videoId;
            syncEmbedToVideoId(videoId, { forceReload: true });
            return;
          }

          if (
            lastSyncedActiveVideoIdRef.current === videoId ||
            embedVideoIdRef.current === videoId
          ) {
            return;
          }

          syncEmbedToVideoId(videoId);
        })
        .catch(() => undefined);
    },
    [
      activeVideoIdRef,
      embedVideoIdRef,
      lastSyncedActiveVideoIdRef,
      publicShare,
      queryClient,
      releaseRef,
      syncEmbedToVideoId,
      userYoutubeOverridesRef,
    ],
  );

  const handleYoutubeEmbedPlayerState = useCallback(
    (playerState: number) => {
      lastYoutubeEmbedPlayerStateRef.current = playerState;
      applyYoutubeEmbedPlayerStateChange({
        playerState,
        clearPlayFromGestureRetries,
        completeEmbedPlaybackHandshake,
        dispatchSession,
        isPausedRef,
        isPlaybackVideoUiLoadingRef,
        isPlayingRef,
        isWithinTrackSwitchGrace,
        notifyEmbedPlaybackEnded,
        ...definedProps({ onEmbedTransportPaused }),
        pendingPlayFromGestureRef,
        playbackIframeRef,
        playbackVideoTransitionTargetIdRef,
        tryConfirmAudibleEmbedPlayback,
      });
    },
    [
      clearPlayFromGestureRetries,
      dispatchSession,
      isPausedRef,
      isPlayingRef,
      isWithinTrackSwitchGrace,
      lastYoutubeEmbedPlayerStateRef,
      notifyEmbedPlaybackEnded,
      completeEmbedPlaybackHandshake,
      onEmbedTransportPaused,
      isPlaybackVideoUiLoadingRef,
      pendingPlayFromGestureRef,
      playbackIframeRef,
      playbackVideoTransitionTargetIdRef,
      tryConfirmAudibleEmbedPlayback,
    ],
  );

  useEffect(() => {
    if (
      !selectShouldRunVisibleTabAudibleSyncPoll({
        transportSessionActive: isPlaying,
        transportPaused: isPaused,
        videoUiLoading: isPlaybackVideoUiLoading,
        embedConfirmed: selectEmbedPlaybackConfirmed(embedSessionRef.current),
        documentHidden,
      })
    ) {
      return;
    }

    const pollAudibleEmbedState = () => {
      if (selectEmbedPlaybackConfirmed(embedSessionRef.current)) {
        return;
      }

      if (!isPlayingRef.current || isPausedRef.current) {
        return;
      }

      syncEmbedPlaybackState();
    };

    pollAudibleEmbedState();
    const intervalId = window.setInterval(
      pollAudibleEmbedState,
      PLAYBACK_EMBED_AUDIBLE_SYNC_POLL_MS,
    );

    return () => {
      window.clearInterval(intervalId);
    };
  }, [
    documentHidden,
    embedSessionRef,
    isPaused,
    isPlaybackVideoUiLoading,
    isPausedRef,
    isPlaying,
    isPlayingRef,
    syncEmbedPlaybackState,
  ]);

  useEffect(() => {
    if (
      !selectShouldRunVisibleTabPlaybackProgressSyncPoll({
        transportSessionActive: isPlaying,
        transportPaused: isPaused,
        documentHidden,
      })
    ) {
      return;
    }

    syncEmbedPlaybackState();
    const intervalId = window.setInterval(
      syncEmbedPlaybackState,
      PLAYBACK_EMBED_PROGRESS_THROTTLE_MS,
    );

    return () => {
      window.clearInterval(intervalId);
    };
  }, [documentHidden, isPaused, isPlaying, syncEmbedPlaybackState]);

  useEffect(
    () => () => {
      clearEmbedProgressResyncTimeout();
    },
    [clearEmbedProgressResyncTimeout],
  );

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") {
        return;
      }

      if (!isPlayingRef.current) {
        return;
      }

      recoverPlaybackAfterTabVisible();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isPlayingRef, recoverPlaybackAfterTabVisible]);

  useEffect(() => {
    if (
      !selectShouldRunHiddenTabPlayerStatePoll({
        transportSessionActive: isPlaying,
        documentHidden,
        transportPaused: isPaused,
        withinTrackSwitchGrace: isWithinTrackSwitchGrace(),
      })
    ) {
      return;
    }

    const pollHiddenTabPlayerState = () => {
      if (document.visibilityState !== "hidden") {
        return;
      }

      syncEmbedPlaybackState();

      if (
        selectShouldAttemptPlayFromGestureDuringHiddenPoll({
          transportSessionActive: isPlayingRef.current,
          documentHidden: true,
          transportPaused: isPausedRef.current,
          withinTrackSwitchGrace: isWithinTrackSwitchGrace(),
        })
      ) {
        attemptPlayFromGesture();
      }
    };

    const intervalId = window.setInterval(
      pollHiddenTabPlayerState,
      HIDDEN_TAB_YOUTUBE_PLAYER_STATE_POLL_MS,
    );

    return () => {
      window.clearInterval(intervalId);
    };
  }, [
    attemptPlayFromGesture,
    documentHidden,
    isPaused,
    isPausedRef,
    isPlaying,
    isPlayingRef,
    isWithinTrackSwitchGrace,
    syncEmbedPlaybackState,
    isPlayingRef.current,
  ]);

  const previousActiveVideoIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      !(activeVideoId && isPlaying) ||
      pendingTrackPosition ||
      pendingPreviewVideoUri ||
      releaseId === null ||
      Number(releaseDetailId) !== Number(releaseId) ||
      playbackVideoTransitionTargetIdRef.current !== null ||
      isWithinTrackSwitchGrace()
    ) {
      return;
    }

    if (
      shouldHoldConfirmedEmbedDuringSimilarQueueFetch({
        similarQueueFetchInFlight: similarQueueFetchInFlightRef.current,
        embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
          embedSessionRef.current,
        ),
      })
    ) {
      return;
    }

    if (lastSyncedActiveVideoIdRef.current === activeVideoId) {
      return;
    }

    lastSyncedActiveVideoIdRef.current = activeVideoId;

    if (embedVideoIdRef.current === activeVideoId) {
      return;
    }

    embedVideoIdRef.current = activeVideoId;
    setEmbedVideoId(activeVideoId);
  }, [
    activeVideoId,
    embedSessionRef,
    embedVideoIdRef,
    isPlaying,
    setEmbedVideoId,
    lastSyncedActiveVideoIdRef,
    isWithinTrackSwitchGrace,
    pendingPreviewVideoUri,
    pendingTrackPosition,
    playbackVideoTransitionTargetIdRef,
    releaseDetailId,
    releaseId,
    similarQueueFetchInFlightRef,
  ]);

  useEffect(() => {
    const previousActiveVideoId = previousActiveVideoIdRef.current;
    previousActiveVideoIdRef.current = activeVideoId;

    if (
      !(activeVideoId && isPlaying) ||
      isPaused ||
      pendingTrackPosition ||
      pendingPreviewVideoUri
    ) {
      return;
    }

    if (
      previousActiveVideoId !== null ||
      pendingPlayFromGestureRef.current ||
      matchedActiveVideoId !== null
    ) {
      return;
    }

    pendingPlayFromGestureRef.current = true;
    markEmbedTrackSwitchGrace();
    schedulePlayFromGestureAttempts();
  }, [
    activeVideoId,
    isPaused,
    isPlaying,
    markEmbedTrackSwitchGrace,
    matchedActiveVideoId,
    pendingPlayFromGestureRef,
    pendingPreviewVideoUri,
    pendingTrackPosition,
    schedulePlayFromGestureAttempts,
  ]);

  useEffect(() => {
    if (
      !(activeVideoId && isPlaybackReady && pendingPlayFromGestureRef.current)
    ) {
      return;
    }

    if (isPlaybackEmbedMounted || playbackIframeRef.current !== null) {
      return;
    }

    schedulePlayFromGestureAttempts();
  }, [
    activeVideoId,
    isPlaybackEmbedMounted,
    isPlaybackReady,
    pendingPlayFromGestureRef,
    playbackIframeRef,
    schedulePlayFromGestureAttempts,
  ]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const iframe = playbackIframeRef.current;

      if (
        !iframe?.contentWindow ||
        event.source !== iframe.contentWindow ||
        !isYoutubeEmbedOrigin(event.origin)
      ) {
        return;
      }

      const message = classifyPlaybackYoutubeEmbedIframeMessage(event.data);

      if (message.kind === "ignored") {
        return;
      }

      if (message.kind === "ready") {
        enableYoutubeIframeListening(iframe);
        onYoutubeEmbedPlayerReady?.();
        return;
      }

      if (message.kind === "error") {
        if (
          shouldIgnoreYoutubeEmbedErrorDuringTrackSwitchGrace({
            errorCode: message.errorCode,
            isWithinTrackSwitchGrace: isWithinTrackSwitchGrace(),
            isPlaybackVideoUiLoading: isPlaybackVideoUiLoadingRef.current,
            hasPlaybackVideoTransitionTarget:
              playbackVideoTransitionTargetIdRef.current !== null,
          })
        ) {
          return;
        }

        onYoutubeEmbedPlaybackError?.(message.errorCode);
        return;
      }

      if (message.kind === "info" || message.kind === "state") {
        commitPlaybackDockVolumeOnPlayerEvent({
          data: event.data,
          videoId: embedVideoIdRef.current,
        });
      }

      if (message.kind === "info") {
        if (isYoutubeEmbedAtOrPastEnd(message.info)) {
          notifyEmbedPlaybackEnded();
          return;
        }

        onEmbedInfoDelivery?.(message.info);

        const previousCurrentTime = lastInfoDeliveryCurrentTimeRef.current;

        if (message.info.currentTime !== undefined) {
          lastInfoDeliveryCurrentTimeRef.current =
            resolveLastInfoDeliveryCurrentTimeAfterInfo({
              previous: lastInfoDeliveryCurrentTimeRef.current,
              next: message.info.currentTime,
              embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
                embedSessionRef.current,
              ),
            });
        }

        if (shouldRequestYoutubeEmbedProgressResync(message.info)) {
          scheduleEmbedProgressResync();
        }

        if (
          tryConfirmAudibleEmbedPlayback({
            ...definedProps({
              playerState: message.info.playerState,
              infoDeliveryCurrentTime: message.info.currentTime,
              previousInfoDeliveryCurrentTime: previousCurrentTime,
            }),
          })
        ) {
          return;
        }

        const infoPlayerState =
          resolveYoutubeEmbedIframeMessagePlayerState(message);

        if (infoPlayerState !== null) {
          handleYoutubeEmbedPlayerState(infoPlayerState);
        }

        return;
      }

      handleYoutubeEmbedPlayerState(message.playerState);
    };

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [
    embedSessionRef,
    embedVideoIdRef,
    handleYoutubeEmbedPlayerState,
    isWithinTrackSwitchGrace,
    lastInfoDeliveryCurrentTimeRef,
    notifyEmbedPlaybackEnded,
    onYoutubeEmbedPlaybackError,
    onEmbedInfoDelivery,
    onYoutubeEmbedPlayerReady,
    playbackIframeRef,
    isPlaybackVideoUiLoadingRef,
    playbackVideoTransitionTargetIdRef,
    scheduleEmbedProgressResync,
    tryConfirmAudibleEmbedPlayback,
  ]);

  const resumePlaybackFromGesture = useCallback(() => {
    schedulePlayFromGestureAttempts();
  }, [schedulePlayFromGestureAttempts]);

  const notifyPlaybackIframeLoaded = useCallback(() => {
    const iframe = playbackIframeRef.current;
    enableYoutubeIframeListening(iframe);
    refreshYoutubeEmbedPlayerLayout({ iframe });
    syncYoutubeEmbedPlaybackProgress(iframe);

    if (isPlayingRef.current && !isPausedRef.current) {
      pendingPlayFromGestureRef.current = true;
    }

    schedulePlayFromGestureAttempts();
  }, [
    isPausedRef,
    isPlayingRef,
    pendingPlayFromGestureRef,
    playbackIframeRef,
    schedulePlayFromGestureAttempts,
  ]);

  const registerPlaybackIframe = useCallback(
    (iframe: HTMLIFrameElement | null) => {
      const previousIframe = playbackIframeRef.current;

      if (!iframe) {
        if (previousIframe) {
          postYoutubePlayerCommand({
            iframe: previousIframe,
            command: "pauseVideo",
          });
        }

        playbackIframeRef.current = null;
        clearEmbedLoadStateSyncTimeout();
        clearEmbedProgressResyncTimeout();
        clearPlayFromGestureRetries();
        return;
      }

      if (previousIframe && previousIframe !== iframe) {
        postYoutubePlayerCommand({
          iframe: previousIframe,
          command: "pauseVideo",
        });
      }

      playbackIframeRef.current = iframe;
      enableYoutubeIframeListening(iframe);

      if (isPlayingRef.current && !isPausedRef.current) {
        refreshYoutubeEmbedPlayerLayout({ iframe });
        syncYoutubeEmbedPlaybackProgress(iframe);
      }

      const embedVideoId = embedVideoIdRef.current;
      const kickEmbedVideoId =
        embedVideoId !== null &&
        shouldKickEmbedPlaybackOnInitialIframeRegister({
          previousIframe,
          iframe,
          embedVideoId,
          isPaused: isPausedRef.current,
          isPlaying: isPlayingRef.current || isPlaying,
        })
          ? embedVideoId
          : null;

      if (kickEmbedVideoId) {
        pendingPlayFromGestureRef.current = true;
        markPersistentYoutubeIframeImperativeLoadDispatched(kickEmbedVideoId);
        beginPlaybackDockVolumeForVideo(kickEmbedVideoId);
        loadAndPlayYoutubeVideo({ iframe, videoId: kickEmbedVideoId });
        schedulePlayFromGestureAttempts();
      }

      const isIframeElementSwap =
        previousIframe !== null && previousIframe !== iframe;

      if (
        isPlaybackEmbedMounted &&
        !pendingPlayFromGestureRef.current &&
        !isIframeElementSwap &&
        previousIframe !== null
      ) {
        setShouldAutoplayEmbed(false);
      }

      setIsPlaybackEmbedMounted(true);
    },
    [
      clearEmbedLoadStateSyncTimeout,
      clearEmbedProgressResyncTimeout,
      clearPlayFromGestureRetries,
      embedVideoIdRef,
      isPausedRef,
      isPlaybackEmbedMounted,
      isPlayingRef,
      pendingPlayFromGestureRef,
      playbackIframeRef,
      schedulePlayFromGestureAttempts,
      isPlaying,
      setIsPlaybackEmbedMounted,
      setShouldAutoplayEmbed,
    ],
  );

  return {
    clearPlayFromGestureRetries,
    schedulePlayFromGestureAttempts,
    syncEmbedToVideoId,
    syncEmbedForQueueItem,
    resolveQueueItemEmbedVideoId,
    prefetchQueueItemEmbed,
    registerPlaybackIframe,
    notifyPlaybackIframeLoaded,
    notifyImperativeEmbedLoadStarted,
    resumePlaybackFromGesture,
    recoverPlaybackAfterTabVisible,
    markEmbedTrackSwitchGrace,
    syncEmbedPlaybackState,
  };
};
