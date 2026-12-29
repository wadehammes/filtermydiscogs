"use client";

import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useCallback,
  useEffect,
  useRef,
} from "react";
import type { SimilarQueueFetchLifecyclePhase } from "src/hooks/useReleasePlaybackSimilarQueue.hook";
import type { PlaybackSkipSentryDetails } from "src/lib/sentry/buildPlaybackSkipSentryEvent";
import type { PlaybackSkipSurface } from "src/lib/sentry/playbackSkipSentryDetails.types";
import type { DiscogsRelease, DiscogsTrack, DiscogsVideo } from "src/types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import { definedProps } from "src/utils/definedProps";
import { resolveEmbedUnavailableWatchdogOutcome } from "src/utils/embedUnavailableWatchdogOutcome";
import { restorePlaybackDockVolumeWhenEmbedAudible } from "src/utils/playbackDockVolumeReapply";
import { shouldRemountYoutubeEmbedAfterEmbedDisabledError } from "src/utils/playbackEmbedDisabledRecovery";
import type { PlaybackEmbedSessionState } from "src/utils/playbackEmbedSession";
import {
  EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
  EMBED_WATCHDOG_SYNC_PROBE_RECHECK_MS,
  type PlaybackEmbedSessionEvent,
  resolvePlaybackEmbedWatchdogDelayMsWithInitialGrace,
  selectEmbedPlaybackConfirmed,
  selectEmbedWatchdogInitialPresentationGracePending,
  selectEmbedWatchdogLoadingRearmCount,
  selectEmbedWatchdogSyncProbeAttempted,
  selectEmbedWatchdogVideoId,
  selectTabVisibleRecoveryEpoch,
  selectTabVisibleSyncConfirmDueAtMs,
  selectTabVisibleWatchdogArmDueAtMs,
} from "src/utils/playbackEmbedSession";
import {
  classifyNetworkConnectionQuality,
  createEmbedPlaybackStartWatchdog,
  getNavigatorNetworkInformation,
  resolveIsCoarsePointerDevice,
  resolvePlaybackEmbedUnavailableWatchdogDelayMs,
  resolvePlaybackEmbedUnavailableWatchdogMs,
  resolvePlaybackVideoUiLoadingTimeoutMs,
  shouldArmPlaybackEmbedStartWatchdog,
} from "src/utils/playbackEmbedStartWatchdog";
import {
  resolveTabVisibleRecoverySchedule,
  shouldHonorTabVisibleRecoveryTimer,
} from "src/utils/playbackEmbedTabVisibleRecovery";
import {
  createPlaybackEmbedUnavailableSkipHandler,
  PLAYBACK_EMBED_UNAVAILABLE_FALLBACK,
} from "src/utils/playbackEmbedUnavailableSkip";
import { logPlaybackEmbedWatchdogDebug } from "src/utils/playbackEmbedWatchdogDebug";
import { resolveQueueItemPreparedYoutubeVideoId } from "src/utils/playbackQueuePresentation";
import { isQueueItemReplayOfActiveSession } from "src/utils/playbackQueueReplay";
import {
  shouldIgnoreConfirmedEmbedLoadStarted,
  shouldRearmEmbedWatchdogAfterSimilarQueueFetchEnd,
  shouldSuppressEmbedLoadStartedDuringSimilarQueueFetch,
} from "src/utils/playbackSimilarQueueEmbedGuard";
import { resolvePlaybackSkipLogDisplay } from "src/utils/playbackSkippedTrackLog";
import type { appendPlaybackSkipAndSchedule } from "src/utils/playbackSkippedTrackToast";
import { resolveEmbedConfirmGateMissingAtSkip } from "src/utils/playbackSkipWatchdogSentryTelemetry";
import {
  resolveCommittedSessionEmbedVideoId,
  resolveNeedsPlaybackVideoSwitch,
} from "src/utils/releasePlaybackActivePresentation";
import {
  resolveEmbedPlaybackIntentActive,
  tryAllowAudibleEmbedPlaybackConfirm,
} from "src/utils/releasePlaybackEmbedConfirm";
import { shouldDeferEmbedStartWatchdogUntilAfterTabVisibleRecovery } from "src/utils/releasePlaybackHiddenTabTransport";
import { YOUTUBE_PLAYER_STATE_PLAYING } from "src/utils/youtubeIframeEvents";

export type PlaybackEmbedYoutubeSyncBridge = {
  notifyImperativeEmbedLoadStarted: () => void;
  syncEmbedPlaybackState: () => void;
};

export type UsePlaybackEmbedOrchestrationRefs = {
  activeTrackAwaitingStatsOverrideRef: RefObject<boolean>;
  activeTrackIndexRef: RefObject<number>;
  activeTrackPositionRef: RefObject<string | null>;
  activeVideoIdRef: RefObject<string | null>;
  awaitingResumeGestureRef: RefObject<boolean>;
  clearPlayFromGestureRetriesRef: RefObject<() => void>;
  dispatchEmbedSessionRef: RefObject<
    (event: PlaybackEmbedSessionEvent) => void
  >;
  embedSessionRef: RefObject<PlaybackEmbedSessionState>;
  embedSrcRecoveryAttemptedVideoIdsRef: RefObject<Set<string>>;
  embedVideoIdRef: RefObject<string | null>;
  isPausedRef: RefObject<boolean>;
  isPlaybackVideoUiLoadingRef: RefObject<boolean>;
  isPlayingRef: RefObject<boolean>;
  isReleasePreviewRef: RefObject<boolean>;
  lastInfoDeliveryCurrentTimeRef: RefObject<number | undefined>;
  lastSyncedActiveVideoIdRef: RefObject<string | null>;
  matchedActiveVideoIdRef: RefObject<string | null>;
  pendingPlayFromGestureRef: RefObject<boolean>;
  playbackHistoryRef: RefObject<PlaybackQueueItem[]>;
  playbackIframeRef: RefObject<HTMLIFrameElement | null>;
  playbackSkipSurfaceRef: RefObject<PlaybackSkipSurface>;
  playbackVideoTransitionTargetIdRef: RefObject<string | null>;
  playbackVideoUiLoadingCycleStartedAtMsRef: RefObject<number | null>;
  playbackVideoUiLoadingEmbedLoadStartedAtMsRef: RefObject<number | null>;
  playbackVideoUiLoadingTargetVideoIdRef: RefObject<string | null>;
  playbackEmbedLoadStartedAtMsRef: RefObject<number | null>;
  lastYoutubeEmbedPlayerStateRef: RefObject<number | undefined>;
  previewVideoRef: RefObject<DiscogsVideo | null>;
  queueRef: RefObject<PlaybackQueueItem[]>;
  releaseRef: RefObject<DiscogsRelease | null>;
  similarQueueFetchInFlightRef: RefObject<boolean>;
  tracksRef: RefObject<DiscogsTrack[]>;
};

export type UsePlaybackEmbedOrchestrationParams = {
  clearPlaybackVideoUiLoading: () => void;
  clearPlaybackVideoUiLoadingSpinnerOnly: () => void;
  dispatchEmbedSession: (event: PlaybackEmbedSessionEvent) => void;
  dockResetEmbedProgress: () => void;
  dockReleaseStaleEmbedProgressGuard: () => void;
  isPlaybackVideoUiLoading: boolean;
  isPlaying: boolean;
  onAppendPlaybackSkip: typeof appendPlaybackSkipAndSchedule;
  playNextRef: RefObject<() => void>;
  refs: UsePlaybackEmbedOrchestrationRefs;
  resolveQueueItemEmbedVideoIdRef: RefObject<
    (item: PlaybackQueueItem) => string | null
  >;
  setPlaybackEmbedRemountNonce: Dispatch<SetStateAction<number>>;
  setPlaybackVideoTransitionTargetIdRef: RefObject<
    (videoId: string | null) => void
  >;
  youtubeSyncBridgeRef: RefObject<PlaybackEmbedYoutubeSyncBridge>;
};

export const usePlaybackEmbedOrchestration = ({
  clearPlaybackVideoUiLoading,
  clearPlaybackVideoUiLoadingSpinnerOnly,
  dispatchEmbedSession,
  dockResetEmbedProgress,
  dockReleaseStaleEmbedProgressGuard,
  isPlaybackVideoUiLoading,
  isPlaying,
  onAppendPlaybackSkip,
  playNextRef,
  refs,
  resolveQueueItemEmbedVideoIdRef,
  setPlaybackEmbedRemountNonce,
  setPlaybackVideoTransitionTargetIdRef,
  youtubeSyncBridgeRef,
}: UsePlaybackEmbedOrchestrationParams) => {
  const lastEmbedUnavailableSkipAtMsRef = useRef<number | null>(null);
  const forceEmbedReloadAfterUnavailableSkipRef = useRef(false);
  const embedSkipTelemetryLatchRef = useRef<{
    embedWatchdogLoadingRearmCount?: number;
    syncProbeAttemptedBeforeSkip?: boolean;
  }>({});
  const embedYoutubePlayerReadyVideoIdRef = useRef<string | null>(null);
  const markEmbedTrackSwitchGraceRef = useRef<() => void>(() => undefined);
  const armEmbedStartWatchdogRef = useRef<() => void>(() => undefined);
  const resolveEmbedWatchdogDelayMsRef = useRef(() =>
    resolvePlaybackEmbedUnavailableWatchdogMs(),
  );
  resolveEmbedWatchdogDelayMsRef.current = () =>
    resolvePlaybackEmbedWatchdogDelayMsWithInitialGrace({
      baseDelayMs: resolvePlaybackEmbedUnavailableWatchdogDelayMs({
        nowMs: Date.now(),
        lastUnavailableSkipAtMs: lastEmbedUnavailableSkipAtMsRef.current,
      }),
      initialPresentationGracePending:
        selectEmbedWatchdogInitialPresentationGracePending(
          refs.embedSessionRef.current,
        ),
    });
  const embedStartWatchdogRef = useRef(
    createEmbedPlaybackStartWatchdog({
      resolveDelayMs: () => resolveEmbedWatchdogDelayMsRef.current(),
      schedule: (callback, delayMs) => window.setTimeout(callback, delayMs),
      cancel: (timeoutId) => {
        window.clearTimeout(timeoutId);
      },
    }),
  );
  const recoverPlaybackAfterTabVisibleRef = useRef<(() => void) | null>(null);
  const embedWatchdogAfterTabVisibleTimeoutRef = useRef<number | null>(null);
  const embedTabVisibleSyncConfirmTimeoutRef = useRef<number | null>(null);
  const embedWatchdogSyncProbeTimeoutRef = useRef<number | null>(null);
  const embedLoadingCapConfirmRetryTimeoutRef = useRef<number | null>(null);
  const clearEmbedWatchdogSyncProbeTimeoutRef = useRef<() => void>(
    () => undefined,
  );
  const clearEmbedWatchdogAfterTabVisibleTimeoutRef = useRef<() => void>(
    () => undefined,
  );
  const confirmEmbedPlaybackIfAudibleRef = useRef<() => boolean>(() => false);
  const clearEmbedTabVisibleSyncConfirmTimeoutRef = useRef<() => void>(
    () => undefined,
  );
  const clearEmbedLoadingCapConfirmRetryTimeoutRef = useRef<() => void>(
    () => undefined,
  );
  const resolveSkipContextRef = useRef<() => PlaybackSkipSentryDetails>(
    () => ({}),
  );
  const embedUnavailableSkipHandlerRef = useRef(
    createPlaybackEmbedUnavailableSkipHandler({
      appendSkip: onAppendPlaybackSkip,
      resolveSkipDisplay: () =>
        resolvePlaybackSkipLogDisplay({
          release: refs.releaseRef.current,
          tracks: refs.tracksRef.current,
          activeTrackIndex: refs.activeTrackIndexRef.current,
          previewVideo: refs.previewVideoRef.current,
        }),
      resolveSkipContext: () => resolveSkipContextRef.current(),
      isSkipAllowed: () =>
        refs.isPlayingRef.current && !refs.isPausedRef.current,
      onBeforeSkip: () => {
        embedStartWatchdogRef.current.disarm();
        clearEmbedWatchdogSyncProbeTimeoutRef.current();
        clearEmbedWatchdogAfterTabVisibleTimeoutRef.current();
        clearEmbedTabVisibleSyncConfirmTimeoutRef.current();
        clearEmbedLoadingCapConfirmRetryTimeoutRef.current();
        refs.lastInfoDeliveryCurrentTimeRef.current = undefined;
        refs.lastYoutubeEmbedPlayerStateRef.current = undefined;
        refs.dispatchEmbedSessionRef.current({ type: "embed/confirm/reset" });
        refs.dispatchEmbedSessionRef.current({
          type: "embed/ui-loading/cleared",
        });
        refs.dispatchEmbedSessionRef.current({
          type: "embed/watchdog/clear-target",
        });
        refs.dispatchEmbedSessionRef.current({
          type: "embed/watchdog/confirm-cleanup",
        });
        refs.dispatchEmbedSessionRef.current({
          type: "embed/tab-visible/schedules-cleared",
        });
        lastEmbedUnavailableSkipAtMsRef.current = Date.now();
        forceEmbedReloadAfterUnavailableSkipRef.current = true;
        setPlaybackVideoTransitionTargetIdRef.current(null);
        markEmbedTrackSwitchGraceRef.current();
        refs.clearPlayFromGestureRetriesRef.current();
        refs.pendingPlayFromGestureRef.current = false;
        embedSkipTelemetryLatchRef.current = {};
      },
    }),
  );
  const onYoutubeEmbedPlaybackErrorRef = useRef<(errorCode: number) => void>(
    () => undefined,
  );

  const forwardYoutubeEmbedPlaybackError = useCallback((errorCode: number) => {
    onYoutubeEmbedPlaybackErrorRef.current(errorCode);
  }, []);

  const clearEmbedWatchdogSyncProbeTimeout = useCallback(() => {
    if (embedWatchdogSyncProbeTimeoutRef.current === null) {
      return;
    }

    window.clearTimeout(embedWatchdogSyncProbeTimeoutRef.current);
    embedWatchdogSyncProbeTimeoutRef.current = null;
  }, []);

  const clearEmbedLoadingCapConfirmRetryTimeout = useCallback(() => {
    if (embedLoadingCapConfirmRetryTimeoutRef.current === null) {
      return;
    }

    window.clearTimeout(embedLoadingCapConfirmRetryTimeoutRef.current);
    embedLoadingCapConfirmRetryTimeoutRef.current = null;
  }, []);

  const clearEmbedWatchdogAfterTabVisibleTimeout = useCallback(() => {
    if (embedWatchdogAfterTabVisibleTimeoutRef.current === null) {
      return;
    }

    window.clearTimeout(embedWatchdogAfterTabVisibleTimeoutRef.current);
    embedWatchdogAfterTabVisibleTimeoutRef.current = null;
  }, []);

  const clearEmbedTabVisibleSyncConfirmTimeout = useCallback(() => {
    if (embedTabVisibleSyncConfirmTimeoutRef.current === null) {
      return;
    }

    window.clearTimeout(embedTabVisibleSyncConfirmTimeoutRef.current);
    embedTabVisibleSyncConfirmTimeoutRef.current = null;
  }, []);

  clearEmbedWatchdogSyncProbeTimeoutRef.current =
    clearEmbedWatchdogSyncProbeTimeout;
  clearEmbedWatchdogAfterTabVisibleTimeoutRef.current =
    clearEmbedWatchdogAfterTabVisibleTimeout;
  clearEmbedTabVisibleSyncConfirmTimeoutRef.current =
    clearEmbedTabVisibleSyncConfirmTimeout;

  clearEmbedLoadingCapConfirmRetryTimeoutRef.current =
    clearEmbedLoadingCapConfirmRetryTimeout;

  const confirmEmbedPlayback = useCallback(() => {
    dispatchEmbedSession({ type: "embed/watchdog/grace-consumed" });
    dispatchEmbedSession({ type: "embed/watchdog/confirm-cleanup" });
    dispatchEmbedSession({ type: "embed/tab-visible/schedules-cleared" });
    clearEmbedWatchdogSyncProbeTimeout();
    clearEmbedWatchdogAfterTabVisibleTimeout();
    clearEmbedTabVisibleSyncConfirmTimeout();
    clearEmbedLoadingCapConfirmRetryTimeout();
    embedStartWatchdogRef.current.disarm();
    dispatchEmbedSession({ type: "embed/playback/confirmed" });
    clearPlaybackVideoUiLoading();
  }, [
    clearEmbedTabVisibleSyncConfirmTimeout,
    clearEmbedLoadingCapConfirmRetryTimeout,
    clearEmbedWatchdogAfterTabVisibleTimeout,
    clearEmbedWatchdogSyncProbeTimeout,
    clearPlaybackVideoUiLoading,
    dispatchEmbedSession,
  ]);

  const confirmEmbedPlaybackIfAudible = useCallback(() => {
    if (selectEmbedPlaybackConfirmed(refs.embedSessionRef.current)) {
      return true;
    }

    const playbackIntentActive = resolveEmbedPlaybackIntentActive({
      isPlaying,
      isPlayingRefValue: refs.isPlayingRef.current,
      isPaused: refs.isPausedRef.current,
      pendingPlayFromGesture: refs.pendingPlayFromGestureRef.current,
      awaitingResumeGesture: refs.awaitingResumeGestureRef.current,
    });

    const lastInfoDeliveryCurrentTime =
      refs.lastInfoDeliveryCurrentTimeRef.current;
    const embedSession = refs.embedSessionRef.current;
    const confirmGateMissingShape = resolveEmbedConfirmGateMissingAtSkip({
      embedConfirmed: embedSession.embedConfirmed,
      loadStartedAtMs: embedSession.loadStartedAtMs,
      videoUiLoadingCycleStartedAtMs:
        embedSession.videoUiLoadingCycleStartedAtMs,
    });
    const cachedPlayingPlayerState =
      confirmGateMissingShape &&
      !refs.isPlaybackVideoUiLoadingRef.current &&
      lastInfoDeliveryCurrentTime === undefined &&
      refs.lastYoutubeEmbedPlayerStateRef.current ===
        YOUTUBE_PLAYER_STATE_PLAYING
        ? YOUTUBE_PLAYER_STATE_PLAYING
        : undefined;

    if (
      !tryAllowAudibleEmbedPlaybackConfirm({
        imperativeEmbedLoadStartedAtMs:
          refs.playbackVideoUiLoadingEmbedLoadStartedAtMsRef.current,
        videoUiLoadingCycleStartedAtMs:
          refs.playbackVideoUiLoadingCycleStartedAtMsRef.current,
        embedLoadStartedAtMs: refs.playbackEmbedLoadStartedAtMsRef.current,
        nowMs: Date.now(),
        transportSessionActive: playbackIntentActive,
        transportPaused: refs.isPausedRef.current,
        includeWatchdogProgressSignal: true,
        isPlaybackVideoUiLoading: refs.isPlaybackVideoUiLoadingRef.current,
        loadingTargetVideoId:
          refs.playbackVideoUiLoadingTargetVideoIdRef.current,
        activeVideoId: refs.activeVideoIdRef.current,
        matchedActiveVideoId: refs.matchedActiveVideoIdRef.current,
        embedVideoId: refs.embedVideoIdRef.current,
        transitionTargetVideoId:
          refs.playbackVideoTransitionTargetIdRef.current,
        watchdogVideoId: selectEmbedWatchdogVideoId(
          refs.embedSessionRef.current,
        ),
        audibleSignal: definedProps({
          playerState: cachedPlayingPlayerState,
        }),
        ...definedProps({
          lastInfoDeliveryCurrentTime,
        }),
      })
    ) {
      return false;
    }

    confirmEmbedPlayback();
    return true;
  }, [confirmEmbedPlayback, isPlaying, refs]);

  confirmEmbedPlaybackIfAudibleRef.current = confirmEmbedPlaybackIfAudible;

  const notifyPlaybackVideoPresentationReady = useCallback(() => {
    const readyVideoId =
      selectEmbedWatchdogVideoId(refs.embedSessionRef.current)?.trim() ??
      refs.embedVideoIdRef.current?.trim() ??
      null;
    embedYoutubePlayerReadyVideoIdRef.current = readyVideoId;

    clearPlaybackVideoUiLoading();
    restorePlaybackDockVolumeWhenEmbedAudible(readyVideoId);

    if (
      !resolveEmbedPlaybackIntentActive({
        isPlaying,
        isPlayingRefValue: refs.isPlayingRef.current,
        isPaused: refs.isPausedRef.current,
        pendingPlayFromGesture: refs.pendingPlayFromGestureRef.current,
        awaitingResumeGesture: refs.awaitingResumeGestureRef.current,
      })
    ) {
      return;
    }

    if (!selectEmbedPlaybackConfirmed(refs.embedSessionRef.current)) {
      confirmEmbedPlaybackIfAudible();
    }
  }, [
    clearPlaybackVideoUiLoading,
    confirmEmbedPlaybackIfAudible,
    isPlaying,
    refs,
  ]);

  const advanceQueueAfterSkip = useCallback(() => {
    playNextRef.current();
  }, [playNextRef]);

  useEffect(() => {
    if (!isPlaybackVideoUiLoading) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (confirmEmbedPlaybackIfAudible()) {
        return;
      }

      clearPlaybackVideoUiLoadingSpinnerOnly();

      clearEmbedLoadingCapConfirmRetryTimeout();
      embedLoadingCapConfirmRetryTimeoutRef.current = window.setTimeout(() => {
        embedLoadingCapConfirmRetryTimeoutRef.current = null;
        confirmEmbedPlaybackIfAudible();
      }, EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    }, resolvePlaybackVideoUiLoadingTimeoutMs());

    return () => {
      window.clearTimeout(timeoutId);
      clearEmbedLoadingCapConfirmRetryTimeout();
    };
  }, [
    clearEmbedLoadingCapConfirmRetryTimeout,
    clearPlaybackVideoUiLoadingSpinnerOnly,
    confirmEmbedPlaybackIfAudible,
    isPlaybackVideoUiLoading,
  ]);

  const finishEmbedUnavailableSkipIfStillUnconfirmed = useCallback(() => {
    if (selectEmbedPlaybackConfirmed(refs.embedSessionRef.current)) {
      dispatchEmbedSession({ type: "embed/watchdog/confirm-cleanup" });
      logPlaybackEmbedWatchdogDebug("watchdog finish: confirmed");
      return;
    }

    if (confirmEmbedPlaybackIfAudible()) {
      logPlaybackEmbedWatchdogDebug("watchdog finish: audible confirm");
      return;
    }

    embedSkipTelemetryLatchRef.current = {
      syncProbeAttemptedBeforeSkip: selectEmbedWatchdogSyncProbeAttempted(
        refs.embedSessionRef.current,
      ),
      embedWatchdogLoadingRearmCount: selectEmbedWatchdogLoadingRearmCount(
        refs.embedSessionRef.current,
      ),
    };
    dispatchEmbedSession({ type: "embed/watchdog/confirm-cleanup" });
    logPlaybackEmbedWatchdogDebug("watchdog finish: unavailable fallback", {
      watchdogVideoId: selectEmbedWatchdogVideoId(refs.embedSessionRef.current),
      embedVideoId: refs.embedVideoIdRef.current,
      visibilityState: document.visibilityState,
    });
    embedUnavailableSkipHandlerRef.current.handleFailure(
      PLAYBACK_EMBED_UNAVAILABLE_FALLBACK,
      advanceQueueAfterSkip,
    );
  }, [
    advanceQueueAfterSkip,
    confirmEmbedPlaybackIfAudible,
    dispatchEmbedSession,
    refs,
  ]);

  const runEmbedUnavailableSkipIfUnconfirmed = useCallback(() => {
    if (confirmEmbedPlaybackIfAudible()) {
      logPlaybackEmbedWatchdogDebug("watchdog tick: audible confirm");
      return;
    }

    const outcome = resolveEmbedUnavailableWatchdogOutcome({
      embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
        refs.embedSessionRef.current,
      ),
      watchdogVideoId: selectEmbedWatchdogVideoId(refs.embedSessionRef.current),
      embedVideoId: refs.embedVideoIdRef.current,
      isPlaybackVideoUiLoading: refs.isPlaybackVideoUiLoadingRef.current,
      rearmCount: selectEmbedWatchdogLoadingRearmCount(
        refs.embedSessionRef.current,
      ),
      youtubePlayerReadyVideoId: embedYoutubePlayerReadyVideoIdRef.current,
      isCoarsePointer: resolveIsCoarsePointerDevice(),
    });

    if (outcome === "defer") {
      logPlaybackEmbedWatchdogDebug("watchdog tick: defer", {
        watchdogVideoId: selectEmbedWatchdogVideoId(
          refs.embedSessionRef.current,
        ),
        embedVideoId: refs.embedVideoIdRef.current,
        embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
          refs.embedSessionRef.current,
        ),
      });
      return;
    }

    if (outcome === "rearm") {
      dispatchEmbedSession({ type: "embed/watchdog/loading-rearm-increment" });
      logPlaybackEmbedWatchdogDebug("watchdog tick: rearm", {
        loadingRearmCount: selectEmbedWatchdogLoadingRearmCount(
          refs.embedSessionRef.current,
        ),
        isPlaybackVideoUiLoading: refs.isPlaybackVideoUiLoadingRef.current,
      });
      armEmbedStartWatchdogRef.current();
      return;
    }

    if (
      !selectEmbedWatchdogSyncProbeAttempted(refs.embedSessionRef.current) &&
      refs.playbackIframeRef.current &&
      resolveEmbedPlaybackIntentActive({
        isPlaying,
        isPlayingRefValue: refs.isPlayingRef.current,
        isPaused: refs.isPausedRef.current,
        pendingPlayFromGesture: refs.pendingPlayFromGestureRef.current,
        awaitingResumeGesture: refs.awaitingResumeGestureRef.current,
      })
    ) {
      dispatchEmbedSession({ type: "embed/watchdog/sync-probe-marked" });
      logPlaybackEmbedWatchdogDebug("watchdog tick: sync probe", {
        recheckMs: EMBED_WATCHDOG_SYNC_PROBE_RECHECK_MS,
      });
      youtubeSyncBridgeRef.current.syncEmbedPlaybackState();
      clearEmbedWatchdogSyncProbeTimeout();
      embedWatchdogSyncProbeTimeoutRef.current = window.setTimeout(() => {
        embedWatchdogSyncProbeTimeoutRef.current = null;
        finishEmbedUnavailableSkipIfStillUnconfirmed();
      }, EMBED_WATCHDOG_SYNC_PROBE_RECHECK_MS);
      return;
    }

    logPlaybackEmbedWatchdogDebug("watchdog tick: finish path");
    finishEmbedUnavailableSkipIfStillUnconfirmed();
  }, [
    clearEmbedWatchdogSyncProbeTimeout,
    confirmEmbedPlaybackIfAudible,
    dispatchEmbedSession,
    finishEmbedUnavailableSkipIfStillUnconfirmed,
    isPlaying,
    refs,
    youtubeSyncBridgeRef,
  ]);

  const armEmbedStartWatchdog = useCallback(() => {
    if (!shouldArmPlaybackEmbedStartWatchdog(document.visibilityState)) {
      logPlaybackEmbedWatchdogDebug("watchdog arm skipped", {
        visibilityState: document.visibilityState,
      });
      return;
    }

    const delayMs = resolveEmbedWatchdogDelayMsRef.current();
    dispatchEmbedSession({
      type: "embed/watchdog/armed",
      delayMs,
    });
    const networkQuality = classifyNetworkConnectionQuality(
      getNavigatorNetworkInformation(),
    );
    logPlaybackEmbedWatchdogDebug("watchdog armed", {
      delayMs,
      networkQuality,
      coarsePointer: window.matchMedia("(pointer: coarse)").matches,
      watchdogVideoId: selectEmbedWatchdogVideoId(refs.embedSessionRef.current),
      embedVideoId: refs.embedVideoIdRef.current,
      embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
        refs.embedSessionRef.current,
      ),
      visibilityState: document.visibilityState,
    });
    embedStartWatchdogRef.current.disarm();
    embedStartWatchdogRef.current.arm(runEmbedUnavailableSkipIfUnconfirmed);
  }, [dispatchEmbedSession, runEmbedUnavailableSkipIfUnconfirmed, refs]);

  armEmbedStartWatchdogRef.current = armEmbedStartWatchdog;

  const scheduleTabVisibleRecoveryAfterVisible = useCallback(() => {
    const nowMs = Date.now();
    const deferWatchdogArm =
      shouldDeferEmbedStartWatchdogUntilAfterTabVisibleRecovery({
        visibilityState: document.visibilityState,
        isPlaying: refs.isPlayingRef.current,
        isPaused: refs.isPausedRef.current,
        embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
          refs.embedSessionRef.current,
        ),
      });
    const { syncConfirmDueAtMs, watchdogArmDueAtMs } =
      resolveTabVisibleRecoverySchedule({
        nowMs,
        deferWatchdogArm,
      });

    clearEmbedTabVisibleSyncConfirmTimeout();
    clearEmbedWatchdogAfterTabVisibleTimeout();

    dispatchEmbedSession({
      type: "embed/tab-visible/recovery-scheduled",
      syncConfirmDueAtMs,
      watchdogArmDueAtMs,
    });

    const scheduledEpoch = selectTabVisibleRecoveryEpoch(
      refs.embedSessionRef.current,
    );

    embedTabVisibleSyncConfirmTimeoutRef.current = window.setTimeout(() => {
      embedTabVisibleSyncConfirmTimeoutRef.current = null;

      if (
        !shouldHonorTabVisibleRecoveryTimer({
          sessionEpoch: selectTabVisibleRecoveryEpoch(
            refs.embedSessionRef.current,
          ),
          scheduledEpoch,
          dueAtMs: selectTabVisibleSyncConfirmDueAtMs(
            refs.embedSessionRef.current,
          ),
          expectedDueAtMs: syncConfirmDueAtMs,
        })
      ) {
        return;
      }

      if (document.visibilityState !== "visible") {
        return;
      }

      if (confirmEmbedPlaybackIfAudibleRef.current()) {
        clearEmbedWatchdogAfterTabVisibleTimeout();
        refs.dispatchEmbedSessionRef.current({
          type: "embed/tab-visible/schedules-cleared",
        });
      }
    }, syncConfirmDueAtMs - nowMs);

    if (watchdogArmDueAtMs === null) {
      return;
    }

    embedWatchdogAfterTabVisibleTimeoutRef.current = window.setTimeout(() => {
      embedWatchdogAfterTabVisibleTimeoutRef.current = null;

      if (
        !shouldHonorTabVisibleRecoveryTimer({
          sessionEpoch: selectTabVisibleRecoveryEpoch(
            refs.embedSessionRef.current,
          ),
          scheduledEpoch,
          dueAtMs: selectTabVisibleWatchdogArmDueAtMs(
            refs.embedSessionRef.current,
          ),
          expectedDueAtMs: watchdogArmDueAtMs,
        })
      ) {
        return;
      }

      if (document.visibilityState !== "visible") {
        return;
      }

      if (selectEmbedPlaybackConfirmed(refs.embedSessionRef.current)) {
        return;
      }

      if (!refs.isPlayingRef.current || refs.isPausedRef.current) {
        return;
      }

      if (confirmEmbedPlaybackIfAudibleRef.current()) {
        return;
      }

      armEmbedStartWatchdogRef.current();
    }, watchdogArmDueAtMs - nowMs);
  }, [
    clearEmbedTabVisibleSyncConfirmTimeout,
    clearEmbedWatchdogAfterTabVisibleTimeout,
    dispatchEmbedSession,
    refs,
  ]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        embedStartWatchdogRef.current.disarm();
        dispatchEmbedSession({ type: "embed/tab-visible/document-hidden" });
        clearEmbedWatchdogAfterTabVisibleTimeout();
        clearEmbedTabVisibleSyncConfirmTimeout();
        return;
      }

      recoverPlaybackAfterTabVisibleRef.current?.();

      if (confirmEmbedPlaybackIfAudibleRef.current()) {
        clearEmbedWatchdogAfterTabVisibleTimeout();
        return;
      }

      scheduleTabVisibleRecoveryAfterVisible();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearEmbedWatchdogAfterTabVisibleTimeout();
      clearEmbedTabVisibleSyncConfirmTimeout();
    };
  }, [
    clearEmbedTabVisibleSyncConfirmTimeout,
    clearEmbedWatchdogAfterTabVisibleTimeout,
    dispatchEmbedSession,
    scheduleTabVisibleRecoveryAfterVisible,
  ]);

  onYoutubeEmbedPlaybackErrorRef.current = (errorCode) => {
    const activeEmbedVideoId = refs.embedVideoIdRef.current;

    if (
      shouldRemountYoutubeEmbedAfterEmbedDisabledError({
        errorCode,
        videoId: activeEmbedVideoId,
        attemptedVideoIds: refs.embedSrcRecoveryAttemptedVideoIdsRef.current,
      })
    ) {
      const trimmedVideoId = activeEmbedVideoId?.trim();

      if (trimmedVideoId) {
        refs.embedSrcRecoveryAttemptedVideoIdsRef.current.add(trimmedVideoId);
      }

      embedUnavailableSkipHandlerRef.current.resetDedupe();
      embedStartWatchdogRef.current.disarm();
      clearEmbedWatchdogSyncProbeTimeoutRef.current();
      refs.dispatchEmbedSessionRef.current({
        type: "embed/watchdog/clear-target",
      });
      refs.dispatchEmbedSessionRef.current({ type: "embed/confirm/reset" });
      markEmbedTrackSwitchGraceRef.current();
      setPlaybackEmbedRemountNonce((previous) => previous + 1);
      return;
    }

    logPlaybackEmbedWatchdogDebug("youtube onError skip", {
      errorCode,
      embedVideoId: activeEmbedVideoId,
    });
    embedUnavailableSkipHandlerRef.current.handleFailure(
      errorCode,
      advanceQueueAfterSkip,
    );
  };

  const notifyPlaybackVideoLoadStarted = useCallback(
    (videoId?: string) => {
      const resolvedVideoId = videoId ?? refs.embedVideoIdRef.current;

      if (
        shouldSuppressEmbedLoadStartedDuringSimilarQueueFetch({
          similarQueueFetchInFlight: refs.similarQueueFetchInFlightRef.current,
          embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
            refs.embedSessionRef.current,
          ),
          resolvedVideoId,
          watchdogVideoId: selectEmbedWatchdogVideoId(
            refs.embedSessionRef.current,
          ),
        })
      ) {
        return;
      }

      if (
        !refs.isPlaybackVideoUiLoadingRef.current &&
        shouldIgnoreConfirmedEmbedLoadStarted({
          embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
            refs.embedSessionRef.current,
          ),
          resolvedVideoId,
          watchdogVideoId: selectEmbedWatchdogVideoId(
            refs.embedSessionRef.current,
          ),
          committedEmbedVideoId: refs.embedVideoIdRef.current,
        })
      ) {
        return;
      }

      const trimmedResolvedVideoId = resolvedVideoId?.trim() ?? null;
      const priorWatchdogVideoId =
        selectEmbedWatchdogVideoId(refs.embedSessionRef.current)?.trim() ??
        null;
      const isNewUploadLoad =
        trimmedResolvedVideoId !== null &&
        priorWatchdogVideoId !== null &&
        priorWatchdogVideoId !== trimmedResolvedVideoId;
      const isFirstUploadLoad =
        trimmedResolvedVideoId !== null && priorWatchdogVideoId === null;
      const isSameUploadReloadWhileLoading =
        refs.isPlaybackVideoUiLoadingRef.current &&
        trimmedResolvedVideoId !== null &&
        (priorWatchdogVideoId === trimmedResolvedVideoId ||
          refs.embedVideoIdRef.current?.trim() === trimmedResolvedVideoId);
      const deferWatchdogForPendingOverrideStats =
        refs.activeTrackAwaitingStatsOverrideRef.current &&
        refs.matchedActiveVideoIdRef.current === null;

      if (isNewUploadLoad) {
        dockResetEmbedProgress();
        youtubeSyncBridgeRef.current.syncEmbedPlaybackState();
      }

      if (
        isNewUploadLoad ||
        isFirstUploadLoad ||
        isSameUploadReloadWhileLoading
      ) {
        youtubeSyncBridgeRef.current.notifyImperativeEmbedLoadStarted();

        if (trimmedResolvedVideoId) {
          refs.lastInfoDeliveryCurrentTimeRef.current = undefined;
          refs.lastYoutubeEmbedPlayerStateRef.current = undefined;
          dispatchEmbedSession({
            type: "embed/load/started",
            videoId: trimmedResolvedVideoId,
            nowMs: Date.now(),
          });
          dispatchEmbedSession({
            type: "embed/watchdog/prepare-load",
            videoId: trimmedResolvedVideoId,
          });
        }

        if (
          !(refs.isPausedRef.current || deferWatchdogForPendingOverrideStats) &&
          trimmedResolvedVideoId &&
          !confirmEmbedPlaybackIfAudible()
        ) {
          armEmbedStartWatchdog();
        }
      } else {
        youtubeSyncBridgeRef.current.syncEmbedPlaybackState();
        confirmEmbedPlaybackIfAudible();
        notifyPlaybackVideoPresentationReady();
      }

      if (
        !(
          isNewUploadLoad ||
          isFirstUploadLoad ||
          isSameUploadReloadWhileLoading
        )
      ) {
        dispatchEmbedSession({
          type: "embed/watchdog/sync-target-video",
          videoId: resolvedVideoId?.trim() ?? null,
        });
      }
    },
    [
      armEmbedStartWatchdog,
      confirmEmbedPlaybackIfAudible,
      dispatchEmbedSession,
      dockResetEmbedProgress,
      notifyPlaybackVideoPresentationReady,
      refs,
      youtubeSyncBridgeRef,
    ],
  );

  const settleSameUploadQueueAdvance = useCallback(
    (options?: { resetProgressForNewRelease?: boolean }) => {
      if (options?.resetProgressForNewRelease) {
        dockResetEmbedProgress();
      } else {
        dockReleaseStaleEmbedProgressGuard();
      }

      youtubeSyncBridgeRef.current.syncEmbedPlaybackState();
      dockReleaseStaleEmbedProgressGuard();
      confirmEmbedPlaybackIfAudible();
      notifyPlaybackVideoPresentationReady();
      youtubeSyncBridgeRef.current.syncEmbedPlaybackState();
    },
    [
      confirmEmbedPlaybackIfAudible,
      dockReleaseStaleEmbedProgressGuard,
      dockResetEmbedProgress,
      notifyPlaybackVideoPresentationReady,
      youtubeSyncBridgeRef,
    ],
  );

  const prepareQueueAdvancePlayback = useCallback(
    (
      item: PlaybackQueueItem | null,
      options?: { forceEmbedReloadAfterUnavailableSkip?: boolean },
    ) => {
      const preparedEmbedVideoId = item
        ? resolveQueueItemPreparedYoutubeVideoId(
            item,
            resolveQueueItemEmbedVideoIdRef.current,
          )
        : null;
      const replaySameTrack =
        item !== null &&
        isQueueItemReplayOfActiveSession(item, {
          release: refs.releaseRef.current,
          activeTrackPosition: refs.activeTrackPositionRef.current,
          isReleasePreview: refs.isReleasePreviewRef.current,
          activeVideoId: refs.activeVideoIdRef.current,
        });
      const forceEmbedReload =
        !preparedEmbedVideoId &&
        (replaySameTrack ||
          (options?.forceEmbedReloadAfterUnavailableSkip ?? false));

      if (
        item !== null &&
        preparedEmbedVideoId &&
        resolveNeedsPlaybackVideoSwitch({
          preparedEmbedVideoId,
          activeVideoId: resolveCommittedSessionEmbedVideoId({
            matchedActiveVideoId: refs.matchedActiveVideoIdRef.current,
            lastSyncedActiveVideoId: refs.lastSyncedActiveVideoIdRef.current,
            embedVideoId: refs.embedVideoIdRef.current,
          }),
          replaySameTrack,
          forceEmbedReload,
        })
      ) {
        dockResetEmbedProgress();
      }
    },
    [dockResetEmbedProgress, resolveQueueItemEmbedVideoIdRef, refs],
  );

  const resetPlaybackSkipState = useCallback(() => {
    embedStartWatchdogRef.current.disarm();
    embedUnavailableSkipHandlerRef.current.resetDedupe();
    dispatchEmbedSession({ type: "embed/watchdog/grace-armed" });
    dispatchEmbedSession({ type: "embed/confirm/reset" });
  }, [dispatchEmbedSession]);

  useEffect(() => {
    return () => {
      refs.clearPlayFromGestureRetriesRef.current();
      embedStartWatchdogRef.current.disarm();
    };
  }, [refs]);

  const handleSimilarQueueFetchLifecycle = useCallback(
    (phase: SimilarQueueFetchLifecyclePhase) => {
      if (phase === "start") {
        embedStartWatchdogRef.current.disarm();
        return;
      }

      if (confirmEmbedPlaybackIfAudibleRef.current()) {
        return;
      }

      const videoId =
        selectEmbedWatchdogVideoId(refs.embedSessionRef.current) ??
        refs.embedVideoIdRef.current;

      if (
        !shouldRearmEmbedWatchdogAfterSimilarQueueFetchEnd({
          embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
            refs.embedSessionRef.current,
          ),
          isPaused: refs.isPausedRef.current,
          isPlaying: refs.isPlayingRef.current,
          isPlaybackVideoUiLoading: refs.isPlaybackVideoUiLoadingRef.current,
          videoId,
        })
      ) {
        return;
      }

      armEmbedStartWatchdogRef.current();
    },
    [refs],
  );

  return {
    armEmbedStartWatchdog,
    confirmEmbedPlayback,
    embedSkipTelemetryLatchRef,
    embedStartWatchdogRef,
    forceEmbedReloadAfterUnavailableSkipRef,
    forwardYoutubeEmbedPlaybackError,
    handleSimilarQueueFetchLifecycle,
    lastEmbedUnavailableSkipAtMsRef,
    markEmbedTrackSwitchGraceRef,
    notifyPlaybackVideoLoadStarted,
    notifyPlaybackVideoPresentationReady,
    prepareQueueAdvancePlayback,
    recoverPlaybackAfterTabVisibleRef,
    resetPlaybackSkipState,
    resolveEmbedWatchdogDelayMsRef,
    resolveSkipContextRef,
    settleSameUploadQueueAdvance,
  };
};
