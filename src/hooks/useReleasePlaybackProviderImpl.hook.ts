"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useAuth } from "src/context/auth.context";
import { useCollectionContext } from "src/context/collection.context";
import { useDiscogsCollectionQuery } from "src/hooks/queries/useDiscogsCollectionQuery";
import { useUserPreferencesQuery } from "src/hooks/queries/useUserPreferencesQuery";
import { useAllReleases } from "src/hooks/useFilterAtoms.hook";
import { usePlaybackTrackYoutubeOverrides } from "src/hooks/usePlaybackTrackYoutubeOverrides.hook";
import { useReleasePlaybackPendingResolution } from "src/hooks/useReleasePlaybackPendingResolution.hook";
import {
  useReleasePlaybackProviderDockEmbed,
  useReleasePlaybackProviderDockTransport,
} from "src/hooks/useReleasePlaybackProviderDock.hook";
import { useReleasePlaybackQueueActions } from "src/hooks/useReleasePlaybackQueueActions.hook";
import { useReleasePlaybackQueueCoordination } from "src/hooks/useReleasePlaybackQueueCoordination.hook";
import { useReleasePlaybackQueueWarmup } from "src/hooks/useReleasePlaybackQueueWarmup.hook";
import { useReleasePlaybackReleaseDetail } from "src/hooks/useReleasePlaybackReleaseDetail.hook";
import {
  usePersistPlaybackSessionOnQueueChange,
  usePersistPlaybackSessionWhilePlaying,
  useRestorePlaybackSessionFromStorage,
} from "src/hooks/useReleasePlaybackSessionPersistence.hook";
import {
  createSimilarQueueMode,
  type SimilarQueueFetchLifecyclePhase,
  type SimilarQueueMode,
  useReleasePlaybackSimilarQueue,
} from "src/hooks/useReleasePlaybackSimilarQueue.hook";
import { useReleasePlaybackTransportToggle } from "src/hooks/useReleasePlaybackTransportToggle.hook";
import { useReleasePlaybackYoutubeEmbed } from "src/hooks/useReleasePlaybackYoutubeEmbed.hook";
import type { PlaybackSkipSentryDetails } from "src/lib/sentry/buildPlaybackSkipSentryEvent";
import { readPlaybackPublicEngagementPlaylistId } from "src/lib/sentry/playbackPublicEngagementPlaylistId.client";
import type { PlaybackSkipSurface } from "src/lib/sentry/playbackSkipSentryDetails.types";
import type { DiscogsRelease, DiscogsTrack, DiscogsVideo } from "src/types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import type {
  ReleasePlaybackActions,
  ReleasePlaybackEmbedProgressState,
  ReleasePlaybackState,
  StartPlaybackParams,
} from "src/types/releasePlaybackContext.types";
import {
  DEFAULT_AUTO_PLAY_ON_QUEUE_ADD,
  DEFAULT_EXTEND_QUEUE_WITH_SIMILAR_RELEASES,
} from "src/types/userPreferences.types";
import { applyPlaybackEmbedSessionEvent } from "src/utils/applyPlaybackEmbedSessionEvent";
import { definedProps } from "src/utils/definedProps";
import { resolveEmbedUnavailableWatchdogOutcome } from "src/utils/embedUnavailableWatchdogOutcome";
import { restorePlaybackDockVolumeWhenEmbedAudible } from "src/utils/playbackDockVolumeReapply";
import { shouldRemountYoutubeEmbedAfterEmbedDisabledError } from "src/utils/playbackEmbedDisabledRecovery";
import {
  initialPlaybackEmbedSessionState,
  type PlaybackEmbedSessionEvent,
  selectEmbedPlaybackConfirmed,
  selectEmbedWatchdogArmedDelayMs,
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
import { buildCurrentQueueItem } from "src/utils/playbackQueue";
import {
  isQueueItemTrackTitlePlaceholder,
  resolvePlaybackPresentationFromQueueItem,
} from "src/utils/playbackQueuePresentation";
import { isQueueItemReplayOfActiveSession } from "src/utils/playbackQueueReplay";
import {
  getSessionRelease,
  initialPlaybackSessionState,
  playbackSessionReducer,
  selectIsMiniPlayerVisible,
  selectIsPaused,
  selectIsPlaying,
} from "src/utils/playbackSessionState";
import {
  shouldIgnoreConfirmedEmbedLoadStarted,
  shouldRearmEmbedWatchdogAfterSimilarQueueFetchEnd,
  shouldSuppressEmbedLoadStartedDuringSimilarQueueFetch,
} from "src/utils/playbackSimilarQueueEmbedGuard";
import { resolvePlaybackSkipLogDisplay } from "src/utils/playbackSkippedTrackLog";
import { appendPlaybackSkipAndSchedule } from "src/utils/playbackSkippedTrackToast";
import {
  resolvePlaybackSkipSurfaceForSentry,
  resolvePlaybackSkipWatchdogTelemetry,
} from "src/utils/playbackSkipWatchdogSentryTelemetry";
import { requestYoutubeEmbedPlaybackSync } from "src/utils/postYoutubePlayerCommand";
import {
  resolveActivePlaybackTitle,
  resolveActivePlaybackTrackTitle,
  resolveActivePlaybackVideo,
  resolveActiveTrackPosition,
  resolveActiveVideoId,
  resolveCommittedSessionEmbedVideoId,
  resolveIsPlaybackReady,
  resolveNeedsPlaybackVideoSwitch,
  resolvePlaybackVideoId,
  resolvePresentationActiveVideoId,
  shouldBeginPlaybackVideoUiLoading,
  shouldClearPlaybackVideoTransition,
} from "src/utils/releasePlaybackActivePresentation";
import {
  EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
  EMBED_WATCHDOG_SYNC_PROBE_RECHECK_MS,
  resolveEmbedPlaybackIntentActive,
  resolvePlaybackEmbedWatchdogDelayMsWithInitialGrace,
  tryAllowAudibleEmbedPlaybackConfirm,
} from "src/utils/releasePlaybackEmbedConfirm";
import { createPlaybackEndedAdvanceHandler } from "src/utils/releasePlaybackEndedAdvance";
import { shouldDeferEmbedStartWatchdogUntilAfterTabVisibleRecovery } from "src/utils/releasePlaybackHiddenTabTransport";
import { resolveIsQueueBuilding } from "src/utils/releasePlaybackPendingResolution";
import { resolvePlaybackSkipSentryDetails } from "src/utils/resolvePlaybackSkipSentryDetails";
import type { PlaybackEmbedSessionRefTarget } from "src/utils/syncPlaybackEmbedSessionRefs";
import { syncPlaybackSessionRefs } from "src/utils/syncPlaybackSessionRefs";
import {
  isAwaitingTrackStatsForYoutubeOverride,
  mergeTrackStatsFromQueryCache,
  resolveActiveTrackHasYoutubeOverride,
} from "src/utils/trackStatsQueryCache";
import { buildTrackKey, formatTrackPositionTitle } from "src/utils/userTrack";
import { recordTrackPlayFromQueueItem } from "src/utils/userTrackRecording";

export const useReleasePlaybackProviderImpl = (): {
  actionsValue: ReleasePlaybackActions;
  embedProgressValue: ReleasePlaybackEmbedProgressState;
  isMiniPlayerVisible: boolean;
  queue: PlaybackQueueItem[];
  stateValue: ReleasePlaybackState;
} => {
  const { state: authState } = useAuth();
  const { isAuthenticated, isCheckingAuth } = authState;
  const {
    state: { fetchingCollection, collection },
  } = useCollectionContext();
  const { data: collectionQueryData, hasNextPage: queryHasNextPage } =
    useDiscogsCollectionQuery({
      username: authState.username || "",
      enabled: false,
    });
  const hasMoreCollectionPages =
    (collectionQueryData?.pages.length ?? 0) > 0
      ? queryHasNextPage
      : Boolean(collection?.pagination?.urls?.next);
  const allReleases = useAllReleases();
  const queryClient = useQueryClient();
  const { data: userPreferences } = useUserPreferencesQuery({
    userId: authState.userId,
    enabled: isAuthenticated,
  });
  const autoPlayOnQueueAdd =
    userPreferences?.autoPlayOnQueueAdd ?? DEFAULT_AUTO_PLAY_ON_QUEUE_ADD;
  const extendQueueWithSimilarReleases =
    userPreferences?.extendQueueWithSimilarReleases ??
    DEFAULT_EXTEND_QUEUE_WITH_SIMILAR_RELEASES;
  const [session, dispatchSession] = useReducer(
    playbackSessionReducer,
    initialPlaybackSessionState,
  );
  const release = getSessionRelease(session);
  const queue = session.queue;
  const playbackHistory = session.playbackHistory;
  const activeTrackIndex = session.activeTrackIndex;
  const previewVideo = session.kind === "idle" ? null : session.previewVideo;
  const pendingTrackPosition = session.pendingTrackPosition;
  const pendingPreviewVideoUri = session.pendingPreviewVideoUri;
  const isPlaying = selectIsPlaying(session);
  const isPaused = selectIsPaused(session);
  const [shouldAutoplayEmbed, setShouldAutoplayEmbed] = useState(false);
  const [isPlaybackEmbedMounted, setIsPlaybackEmbedMounted] = useState(false);
  const [playbackEmbedRemountNonce, setPlaybackEmbedRemountNonce] = useState(0);
  const embedSrcRecoveryAttemptedVideoIdsRef = useRef<Set<string>>(new Set());
  const [embedVideoId, setEmbedVideoId] = useState<string | null>(null);
  const [playbackVideoTransitionTargetId, setPlaybackVideoTransitionTargetId] =
    useState<string | null>(null);
  const [isPlaybackVideoUiLoading, setIsPlaybackVideoUiLoading] =
    useState(false);
  const [playbackTrackTitleOverride, setPlaybackTrackTitleOverride] = useState<
    string | null
  >(null);
  const [nowPlayingQueueItem, setNowPlayingQueueItem] =
    useState<PlaybackQueueItem | null>(null);
  const isPlaybackVideoUiLoadingRef = useRef(false);
  const playbackVideoTransitionTargetIdRef = useRef<string | null>(null);
  const playbackVideoUiLoadingTargetVideoIdRef = useRef<string | null>(null);
  const playbackVideoUiLoadingEmbedLoadStartedAtMsRef = useRef<number | null>(
    null,
  );
  const playbackVideoUiLoadingCycleStartedAtMsRef = useRef<number | null>(null);
  const activeVideoIdRef = useRef<string | null>(null);
  const activeTrackPositionRef = useRef<string | null>(null);
  const isReleasePreviewRef = useRef(false);
  const hasAttemptedRestoreRef = useRef(false);
  const awaitingResumeGestureRef = useRef(false);
  const pendingPlayFromGestureRef = useRef(false);
  const shouldRebuildAlbumQueueRef = useRef(false);
  const similarQueueModeRef = useRef<SimilarQueueMode>(
    createSimilarQueueMode(false),
  );
  const similarQueueGenerationRef = useRef(0);
  const similarQueueFetchInFlightRef = useRef(false);
  const similarQueueTailToastShownRef = useRef(false);
  const queueManuallyExtendedRef = useRef(false);
  const similarQueueSuppressedAfterClearRef = useRef(false);
  const playFromGestureRetryTimeoutsRef = useRef<number[]>([]);
  const playbackIframeRef = useRef<HTMLIFrameElement | null>(null);
  const embedVideoIdRef = useRef<string | null>(null);
  const lastSyncedActiveVideoIdRef = useRef<string | null>(null);
  const isPausedRef = useRef(isPaused);
  const releaseRef = useRef<DiscogsRelease | null>(null);
  const queueRef = useRef(queue);
  const playbackHistoryRef = useRef(playbackHistory);
  const autoPlayOnQueueAddRef = useRef(autoPlayOnQueueAdd);
  const extendQueueWithSimilarReleasesRef = useRef(
    extendQueueWithSimilarReleases,
  );
  const tracksRef = useRef<DiscogsTrack[]>([]);
  const videosRef = useRef<DiscogsVideo[]>([]);
  const activeTrackIndexRef = useRef(activeTrackIndex);
  const releaseDetailIdRef = useRef<number | undefined>(undefined);
  const startPlaybackRef = useRef<(params: StartPlaybackParams) => void>(
    () => undefined,
  );
  const playNextRef = useRef<() => void>(() => undefined);
  const extendQueueTailRef = useRef<() => Promise<boolean>>(async () => false);
  const isPlayingRef = useRef(isPlaying);
  const previewVideoRef = useRef<DiscogsVideo | null>(null);
  const clearPlayFromGestureRetriesRef = useRef<() => void>(() => undefined);
  const embedSessionRef = useRef(initialPlaybackEmbedSessionState);
  const embedSessionRefTargets = useMemo<PlaybackEmbedSessionRefTarget>(
    () => ({
      isPlaybackVideoUiLoading: isPlaybackVideoUiLoadingRef,
      playbackVideoUiLoadingEmbedLoadStartedAtMs:
        playbackVideoUiLoadingEmbedLoadStartedAtMsRef,
      playbackVideoUiLoadingCycleStartedAtMs:
        playbackVideoUiLoadingCycleStartedAtMsRef,
      playbackVideoUiLoadingTargetVideoId:
        playbackVideoUiLoadingTargetVideoIdRef,
    }),
    [],
  );
  const dispatchEmbedSessionRef = useRef<
    (event: PlaybackEmbedSessionEvent) => void
  >(() => undefined);
  const dispatchEmbedSession = useCallback(
    (event: PlaybackEmbedSessionEvent) => {
      const next = applyPlaybackEmbedSessionEvent(
        embedSessionRef,
        event,
        embedSessionRefTargets,
      );
      setIsPlaybackVideoUiLoading(next.videoUiLoading);
    },
    [embedSessionRefTargets],
  );
  dispatchEmbedSessionRef.current = dispatchEmbedSession;
  const resetEmbedSession = useCallback(() => {
    applyPlaybackEmbedSessionEvent(
      embedSessionRef,
      { type: "embed/session/reset" },
      embedSessionRefTargets,
    );
    setIsPlaybackVideoUiLoading(false);
  }, [embedSessionRefTargets]);
  const lastEmbedUnavailableSkipAtMsRef = useRef<number | null>(null);
  const forceEmbedReloadAfterUnavailableSkipRef = useRef(false);
  const setPlaybackVideoTransitionTargetIdRef = useRef<
    (videoId: string | null) => void
  >(() => undefined);
  const embedSkipTelemetryLatchRef = useRef<{
    embedWatchdogLoadingRearmCount?: number;
    syncProbeAttemptedBeforeSkip?: boolean;
  }>({});
  const playbackSkipSurfaceRef = useRef<PlaybackSkipSurface>("unknown");
  const embedYoutubePlayerReadyVideoIdRef = useRef<string | null>(null);
  const lastInfoDeliveryCurrentTimeRef = useRef<number | undefined>(undefined);
  const markEmbedTrackSwitchGraceRef = useRef<() => void>(() => undefined);
  const armEmbedStartWatchdogRef = useRef<() => void>(() => undefined);
  const clearPlaybackVideoUiLoadingRef = useRef<() => void>(() => undefined);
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
          embedSessionRef.current,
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
      appendSkip: appendPlaybackSkipAndSchedule,
      resolveSkipDisplay: () =>
        resolvePlaybackSkipLogDisplay({
          release: releaseRef.current,
          tracks: tracksRef.current,
          activeTrackIndex: activeTrackIndexRef.current,
          previewVideo: previewVideoRef.current,
        }),
      resolveSkipContext: () => resolveSkipContextRef.current(),
      isSkipAllowed: () => isPlayingRef.current && !isPausedRef.current,
      onBeforeSkip: () => {
        embedStartWatchdogRef.current.disarm();
        clearEmbedWatchdogSyncProbeTimeoutRef.current();
        clearEmbedWatchdogAfterTabVisibleTimeoutRef.current();
        clearEmbedTabVisibleSyncConfirmTimeoutRef.current();
        clearEmbedLoadingCapConfirmRetryTimeoutRef.current();
        lastInfoDeliveryCurrentTimeRef.current = undefined;
        dispatchEmbedSessionRef.current({ type: "embed/confirm/reset" });
        dispatchEmbedSessionRef.current({ type: "embed/ui-loading/cleared" });
        dispatchEmbedSessionRef.current({
          type: "embed/watchdog/clear-target",
        });
        dispatchEmbedSessionRef.current({
          type: "embed/watchdog/confirm-cleanup",
        });
        dispatchEmbedSessionRef.current({
          type: "embed/tab-visible/schedules-cleared",
        });
        lastEmbedUnavailableSkipAtMsRef.current = Date.now();
        forceEmbedReloadAfterUnavailableSkipRef.current = true;
        setPlaybackVideoTransitionTargetIdRef.current(null);
        markEmbedTrackSwitchGraceRef.current();
        clearPlayFromGestureRetriesRef.current();
        pendingPlayFromGestureRef.current = false;
        embedSkipTelemetryLatchRef.current = {};
      },
    }),
  );
  const onYoutubeEmbedPlaybackErrorRef = useRef<(errorCode: number) => void>(
    () => undefined,
  );
  autoPlayOnQueueAddRef.current = autoPlayOnQueueAdd;
  extendQueueWithSimilarReleasesRef.current = extendQueueWithSimilarReleases;
  syncPlaybackSessionRefs(session, {
    release: releaseRef,
    queue: queueRef,
    playbackHistory: playbackHistoryRef,
    activeTrackIndex: activeTrackIndexRef,
    previewVideo: previewVideoRef,
    isPlaying: isPlayingRef,
    isPaused: isPausedRef,
  });

  const {
    abortUnresolvedPlayback,
    maybePushCurrentToHistory,
    persistPlaybackSession,
    prependCurrentToUpcoming,
    setUpcomingQueue,
    tryAutoStartOnEmptyQueue,
    updateUpcomingQueue,
  } = useReleasePlaybackQueueCoordination({
    autoPlayOnQueueAddRef,
    dispatchSession,
    embedVideoIdRef,
    activeVideoIdRef,
    isPlayingRef,
    lastSyncedActiveVideoIdRef,
    previewVideoRef,
    queueRef,
    releaseRef,
    sessionQueue: session.queue,
    activeTrackIndexRef,
    tracksRef,
    setEmbedVideoId,
    setShouldAutoplayEmbed,
  });

  usePersistPlaybackSessionOnQueueChange({
    sessionQueue: session.queue,
    persistPlaybackSession,
  });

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
        selectEmbedWatchdogVideoId(embedSessionRef.current) ??
        embedVideoIdRef.current;

      if (
        !shouldRearmEmbedWatchdogAfterSimilarQueueFetchEnd({
          embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
            embedSessionRef.current,
          ),
          isPaused: isPausedRef.current,
          isPlaying: isPlayingRef.current,
          isPlaybackVideoUiLoading: isPlaybackVideoUiLoadingRef.current,
          videoId,
        })
      ) {
        return;
      }

      armEmbedStartWatchdogRef.current();
    },
    [],
  );

  const { extendQueueTail, maybeExtendQueueTail, isSimilarQueueLoading } =
    useReleasePlaybackSimilarQueue({
      queryClient,
      allReleases,
      updateUpcomingQueue,
      onSimilarQueueFetchLifecycle: handleSimilarQueueFetchLifecycle,
      refs: {
        queueRef,
        previewVideoRef,
        releaseRef,
        tracksRef,
        activeTrackIndexRef,
        similarQueueModeRef,
        similarQueueGenerationRef,
        similarQueueFetchInFlightRef,
        similarQueueTailToastShownRef,
        queueManuallyExtendedRef,
        extendQueueWithSimilarReleasesRef,
        similarQueueSuppressedAfterClearRef,
      },
    });

  const {
    isLoading,
    playbackMatchIndex,
    releaseDetailId,
    releaseId,
    tracks,
    videos,
  } = useReleasePlaybackReleaseDetail({
    release,
    isPlaying,
    tracksRef,
    videosRef,
    releaseDetailIdRef,
  });

  const activeTrack = tracks[activeTrackIndex] ?? null;

  const activeVideo = useMemo(
    () =>
      resolveActivePlaybackVideo({
        previewVideo,
        activeTrack,
        videos,
        playbackMatchIndex,
      }),
    [activeTrack, playbackMatchIndex, previewVideo, videos],
  );

  const isReleasePreview = previewVideo !== null;
  isReleasePreviewRef.current = isReleasePreview;

  const activeTrackPosition = resolveActiveTrackPosition({
    isReleasePreview,
    trackPosition: activeTrack?.position ?? null,
  });
  activeTrackPositionRef.current = activeTrackPosition;

  const playbackYoutubeOverrideTrackKeys = useMemo(() => {
    if (!(release && activeTrackPosition)) {
      return [] as string[];
    }

    return [buildTrackKey(release.instance_id, activeTrackPosition)];
  }, [activeTrackPosition, release]);

  const userYoutubeOverrides = usePlaybackTrackYoutubeOverrides({
    userId: authState.userId,
    queue: session.queue,
    additionalTrackKeys: playbackYoutubeOverrideTrackKeys,
  });
  const userYoutubeOverridesRef = useRef(userYoutubeOverrides);
  userYoutubeOverridesRef.current = userYoutubeOverrides;

  const matchedActiveVideoId = resolveActiveVideoId(activeVideo);
  const matchedActiveVideoIdRef = useRef<string | null>(null);
  matchedActiveVideoIdRef.current = matchedActiveVideoId;

  const activeVideoId = useMemo(
    () =>
      resolvePresentationActiveVideoId(
        matchedActiveVideoId,
        release && activeTrack
          ? userYoutubeOverrides.get(
              buildTrackKey(release.instance_id, activeTrack.position),
            )
          : undefined,
        embedVideoId,
      ),
    [
      activeTrack,
      embedVideoId,
      matchedActiveVideoId,
      release,
      userYoutubeOverrides,
    ],
  );
  activeVideoIdRef.current = activeVideoId;

  const activeTrackStats = useMemo(
    () => mergeTrackStatsFromQueryCache(queryClient, authState.userId),
    [authState.userId, queryClient],
  );

  const activeTrackKey =
    release && activeTrack
      ? buildTrackKey(release.instance_id, activeTrack.position)
      : null;

  const activeTrackResolvedOverrideId =
    activeTrackKey != null
      ? userYoutubeOverrides.get(activeTrackKey)?.trim()
      : undefined;

  const activeTrackAwaitingStatsOverride = useMemo(
    () =>
      isAwaitingTrackStatsForYoutubeOverride({
        isPlaying,
        userId: authState.userId,
        trackKey: activeTrackKey,
        resolvedOverrideId: activeTrackResolvedOverrideId,
        stats: activeTrackStats,
      }),
    [
      activeTrackKey,
      activeTrackResolvedOverrideId,
      activeTrackStats,
      authState.userId,
      isPlaying,
    ],
  );

  const activeTrackAwaitingStatsOverrideRef = useRef(
    activeTrackAwaitingStatsOverride,
  );
  activeTrackAwaitingStatsOverrideRef.current =
    activeTrackAwaitingStatsOverride;

  resolveSkipContextRef.current = () => {
    const activeRelease = releaseRef.current;
    const activeTracks = tracksRef.current;
    const activeIndex = activeTrackIndexRef.current;
    const activeTrackForSkip = activeTracks[activeIndex];
    const trackPosition = activeTrackForSkip?.position?.trim() ?? "";
    const trackKey =
      activeRelease && trackPosition
        ? buildTrackKey(activeRelease.instance_id, trackPosition)
        : undefined;

    const publicPlaylistId = readPlaybackPublicEngagementPlaylistId();
    const resolvedYoutubeVideoId =
      selectEmbedWatchdogVideoId(embedSessionRef.current) ??
      embedVideoIdRef.current;
    const userYoutubeOverrideId = trackKey
      ? userYoutubeOverridesRef.current.get(trackKey)?.trim()
      : undefined;
    const discogsMatchedYoutubeId = matchedActiveVideoIdRef.current;
    const watchdogMs =
      selectEmbedWatchdogArmedDelayMs(embedSessionRef.current) ??
      resolveEmbedWatchdogDelayMsRef.current();
    const connectionQuality = classifyNetworkConnectionQuality(
      getNavigatorNetworkInformation(),
    );
    const latch = embedSkipTelemetryLatchRef.current;
    const embedWatchdogLoadingRearmCount =
      latch.embedWatchdogLoadingRearmCount ??
      selectEmbedWatchdogLoadingRearmCount(embedSessionRef.current);
    const syncProbeAttemptedBeforeSkip =
      latch.syncProbeAttemptedBeforeSkip ??
      selectEmbedWatchdogSyncProbeAttempted(embedSessionRef.current);
    const playbackSurface = resolvePlaybackSkipSurfaceForSentry({
      publicPlaylistId,
      previewVideoTitle: previewVideoRef.current?.title ?? null,
      lastStartSurface: playbackSkipSurfaceRef.current,
    });

    return {
      ...resolvePlaybackSkipSentryDetails(
        definedProps({
          release: activeRelease,
          tracks: activeTracks,
          activeTrackIndex: activeIndex,
          previewVideo: previewVideoRef.current,
          youtubeVideoId: resolvedYoutubeVideoId,
          userYoutubeOverrideId,
          discogsMatchedYoutubeId,
          watchdogMs,
          connectionQuality,
        }),
      ),
      ...resolvePlaybackSkipWatchdogTelemetry({
        nowMs: Date.now(),
        documentHidden: document.visibilityState === "hidden",
        embedSession: embedSessionRef.current,
        pendingPlayFromGesture: pendingPlayFromGestureRef.current,
        embedWatchdogLoadingRearmCount,
        syncProbeAttemptedBeforeSkip,
        watchdogVideoId: selectEmbedWatchdogVideoId(embedSessionRef.current),
        embedVideoId: embedVideoIdRef.current,
        discogsMatchedYoutubeId,
        userYoutubeOverrideId: userYoutubeOverrideId ?? null,
        resolvedYoutubeVideoId,
        connectionQuality,
        watchdogMs,
        playbackSurface,
        playbackHistoryLength: playbackHistoryRef.current.length,
        upcomingQueueLength: queueRef.current.length,
        similarTailLoading: similarQueueFetchInFlightRef.current,
        priorUnavailableSkipInSession:
          lastEmbedUnavailableSkipAtMsRef.current != null,
        lastInfoDeliveryCurrentTime: lastInfoDeliveryCurrentTimeRef.current,
      }),
      ...(publicPlaylistId ? { publicPlaylistId } : {}),
    };
  };

  const activeTrackHasYoutubeOverride = useMemo(
    () =>
      resolveActiveTrackHasYoutubeOverride({
        resolvedOverrideId: activeTrackResolvedOverrideId,
        isAwaitingStatsOverride: activeTrackAwaitingStatsOverride,
        embedVideoId,
        matchedVideoId: matchedActiveVideoId,
      }),
    [
      activeTrackAwaitingStatsOverride,
      activeTrackResolvedOverrideId,
      embedVideoId,
      matchedActiveVideoId,
    ],
  );

  const nowPlayingPresentation =
    nowPlayingQueueItem &&
    !isQueueItemTrackTitlePlaceholder(nowPlayingQueueItem)
      ? resolvePlaybackPresentationFromQueueItem(nowPlayingQueueItem)
      : null;

  const activePlaybackTitle = resolveActivePlaybackTitle({
    isReleasePreview,
    previewTitle: activeVideo?.title ?? null,
    trackTitle:
      nowPlayingPresentation?.trackTitle ??
      resolveActivePlaybackTrackTitle({
        activeTrackTitle:
          activeTrack?.title && activeTrack.position
            ? formatTrackPositionTitle(activeTrack.position, activeTrack.title)
            : activeTrack?.title,
        playbackTrackTitleOverride,
      }),
  });

  const activePlaybackArtist = nowPlayingPresentation?.artistLabel ?? null;

  const isMiniPlayerVisible = selectIsMiniPlayerVisible(session);

  const playbackVideoId = useMemo(
    () =>
      resolvePlaybackVideoId({
        transitionTargetVideoId: playbackVideoTransitionTargetId,
        pendingTrackPosition,
        pendingPreviewVideoUri,
        embedVideoId,
        activeVideoId,
      }),
    [
      activeVideoId,
      embedVideoId,
      pendingPreviewVideoUri,
      pendingTrackPosition,
      playbackVideoTransitionTargetId,
    ],
  );

  const setPlaybackVideoTransitionTargetIdWithRef = useCallback(
    (videoId: string | null) => {
      playbackVideoTransitionTargetIdRef.current = videoId;
      setPlaybackVideoTransitionTargetId(videoId);
    },
    [],
  );
  setPlaybackVideoTransitionTargetIdRef.current =
    setPlaybackVideoTransitionTargetIdWithRef;

  const beginPlaybackVideoUiLoading = useCallback(() => {
    dispatchEmbedSession({
      type: "embed/ui-loading/began",
      nowMs: Date.now(),
    });
  }, [dispatchEmbedSession]);

  const setPlaybackVideoUiLoadingTargetId = useCallback(
    (videoId: string | null) => {
      dispatchEmbedSession({
        type: "embed/ui-loading/target-set",
        targetVideoId: videoId,
      });
    },
    [dispatchEmbedSession],
  );

  const clearPlaybackVideoUiLoading = useCallback(() => {
    dispatchEmbedSession({ type: "embed/ui-loading/cleared" });
  }, [dispatchEmbedSession]);

  const clearPlaybackVideoUiLoadingSpinnerOnly = useCallback(() => {
    dispatchEmbedSession({ type: "embed/ui-loading/spinner-cleared" });
  }, [dispatchEmbedSession]);

  clearPlaybackVideoUiLoadingRef.current = clearPlaybackVideoUiLoading;

  useEffect(() => {
    if (
      !shouldClearPlaybackVideoTransition({
        transitionTargetVideoId: playbackVideoTransitionTargetId,
        activeVideoId,
        pendingTrackPosition,
        pendingPreviewVideoUri,
      })
    ) {
      return;
    }

    setPlaybackVideoTransitionTargetIdWithRef(null);
  }, [
    activeVideoId,
    pendingPreviewVideoUri,
    pendingTrackPosition,
    playbackVideoTransitionTargetId,
    setPlaybackVideoTransitionTargetIdWithRef,
  ]);

  const isPlaybackVideoLoading = isPlaybackVideoUiLoading;
  const isPlaybackVideoTransitionPending =
    playbackVideoTransitionTargetId !== null;

  const isPlaybackReady = resolveIsPlaybackReady({
    isPlaying,
    playbackVideoId,
  });

  const canPlayPrevious = isPlaybackReady && playbackHistory.length > 0;
  const canPlayNext = isPlaybackReady && queue.length > 0;

  const dockEmbed = useReleasePlaybackProviderDockEmbed();

  const handlePlaybackEnded = useMemo(
    () =>
      createPlaybackEndedAdvanceHandler({
        isPlayingRef,
        isPausedRef,
        queueRef,
        extendQueueTailRef,
        playNextRef,
      }),
    [],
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
    if (selectEmbedPlaybackConfirmed(embedSessionRef.current)) {
      return true;
    }

    const playbackIntentActive = resolveEmbedPlaybackIntentActive({
      isPlaying,
      isPlayingRefValue: isPlayingRef.current,
      isPaused: isPausedRef.current,
      pendingPlayFromGesture: pendingPlayFromGestureRef.current,
      awaitingResumeGesture: awaitingResumeGestureRef.current,
    });

    const lastInfoDeliveryCurrentTime = lastInfoDeliveryCurrentTimeRef.current;

    if (
      !tryAllowAudibleEmbedPlaybackConfirm({
        imperativeEmbedLoadStartedAtMs:
          playbackVideoUiLoadingEmbedLoadStartedAtMsRef.current,
        videoUiLoadingCycleStartedAtMs:
          playbackVideoUiLoadingCycleStartedAtMsRef.current,
        nowMs: Date.now(),
        transportSessionActive: playbackIntentActive,
        transportPaused: isPausedRef.current,
        includeWatchdogProgressSignal: true,
        isPlaybackVideoUiLoading: isPlaybackVideoUiLoadingRef.current,
        loadingTargetVideoId: playbackVideoUiLoadingTargetVideoIdRef.current,
        activeVideoId: activeVideoIdRef.current,
        matchedActiveVideoId: matchedActiveVideoIdRef.current,
        embedVideoId: embedVideoIdRef.current,
        transitionTargetVideoId: playbackVideoTransitionTargetIdRef.current,
        watchdogVideoId: selectEmbedWatchdogVideoId(embedSessionRef.current),
        ...definedProps({
          lastInfoDeliveryCurrentTime,
        }),
      })
    ) {
      return false;
    }

    confirmEmbedPlayback();
    return true;
  }, [confirmEmbedPlayback, isPlaying]);

  confirmEmbedPlaybackIfAudibleRef.current = confirmEmbedPlaybackIfAudible;

  const notifyPlaybackVideoPresentationReady = useCallback(() => {
    const readyVideoId =
      selectEmbedWatchdogVideoId(embedSessionRef.current)?.trim() ??
      embedVideoIdRef.current?.trim() ??
      null;
    embedYoutubePlayerReadyVideoIdRef.current = readyVideoId;

    clearPlaybackVideoUiLoading();
    restorePlaybackDockVolumeWhenEmbedAudible(readyVideoId);

    if (
      !resolveEmbedPlaybackIntentActive({
        isPlaying,
        isPlayingRefValue: isPlayingRef.current,
        isPaused: isPausedRef.current,
        pendingPlayFromGesture: pendingPlayFromGestureRef.current,
        awaitingResumeGesture: awaitingResumeGestureRef.current,
      })
    ) {
      return;
    }

    if (!selectEmbedPlaybackConfirmed(embedSessionRef.current)) {
      confirmEmbedPlaybackIfAudible();
    }
  }, [clearPlaybackVideoUiLoading, confirmEmbedPlaybackIfAudible, isPlaying]);

  const {
    clearPlayFromGestureRetries,
    schedulePlayFromGestureAttempts,
    syncEmbedToVideoId,
    syncEmbedForQueueItem,
    resolveQueueItemEmbedVideoId,
    prefetchQueueItemEmbed,
    registerPlaybackIframe: registerPlaybackIframeBase,
    notifyPlaybackIframeLoaded,
    notifyImperativeEmbedLoadStarted,
    resumePlaybackFromGesture,
    recoverPlaybackAfterTabVisible,
    markEmbedTrackSwitchGrace,
    syncEmbedPlaybackState,
  } = useReleasePlaybackYoutubeEmbed({
    queryClient,
    dispatchSession,
    refs: {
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
      embedSessionRef,
      similarQueueFetchInFlightRef,
      playFromGestureRetryTimeoutsRef,
      lastInfoDeliveryCurrentTimeRef,
      releaseRef,
      tracksRef,
      videosRef,
    },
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
    onPlaybackEnded: handlePlaybackEnded,
    onYoutubeEmbedPlaybackError: forwardYoutubeEmbedPlaybackError,
    onEmbedPlaybackConfirmed: confirmEmbedPlayback,
    onYoutubeEmbedPlayerReady: notifyPlaybackVideoPresentationReady,
    onEmbedInfoDelivery: dockEmbed.handleInfoDelivery,
    onEmbedTransportPaused: () => {
      embedStartWatchdogRef.current.disarm();
    },
    onImperativeEmbedLoadStarted: () => {
      dispatchEmbedSession({
        type: "embed/imperative-load/started",
        nowMs: Date.now(),
      });
    },
    userYoutubeOverridesRef,
  });

  clearPlayFromGestureRetriesRef.current = clearPlayFromGestureRetries;
  recoverPlaybackAfterTabVisibleRef.current = recoverPlaybackAfterTabVisible;
  markEmbedTrackSwitchGraceRef.current = markEmbedTrackSwitchGrace;

  const dockTransport = useReleasePlaybackProviderDockTransport({
    playbackIframeRef,
    lastInfoDeliveryCurrentTimeRef,
    registerPlaybackIframeBase,
    embedProgress: dockEmbed.embedProgress,
    applyLocalSeekSeconds: dockEmbed.applyLocalSeekSeconds,
    isPlaybackReady,
  });

  const advanceQueueAfterSkip = useCallback(() => {
    playNextRef.current();
  }, []);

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
    if (selectEmbedPlaybackConfirmed(embedSessionRef.current)) {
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
        embedSessionRef.current,
      ),
      embedWatchdogLoadingRearmCount: selectEmbedWatchdogLoadingRearmCount(
        embedSessionRef.current,
      ),
    };
    dispatchEmbedSession({ type: "embed/watchdog/confirm-cleanup" });
    logPlaybackEmbedWatchdogDebug("watchdog finish: unavailable fallback", {
      watchdogVideoId: selectEmbedWatchdogVideoId(embedSessionRef.current),
      embedVideoId: embedVideoIdRef.current,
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
  ]);

  const runEmbedUnavailableSkipIfUnconfirmed = useCallback(() => {
    if (confirmEmbedPlaybackIfAudible()) {
      logPlaybackEmbedWatchdogDebug("watchdog tick: audible confirm");
      return;
    }

    const outcome = resolveEmbedUnavailableWatchdogOutcome({
      embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
        embedSessionRef.current,
      ),
      watchdogVideoId: selectEmbedWatchdogVideoId(embedSessionRef.current),
      embedVideoId: embedVideoIdRef.current,
      isPlaybackVideoUiLoading: isPlaybackVideoUiLoadingRef.current,
      rearmCount: selectEmbedWatchdogLoadingRearmCount(embedSessionRef.current),
      youtubePlayerReadyVideoId: embedYoutubePlayerReadyVideoIdRef.current,
    });

    if (outcome === "defer") {
      logPlaybackEmbedWatchdogDebug("watchdog tick: defer", {
        watchdogVideoId: selectEmbedWatchdogVideoId(embedSessionRef.current),
        embedVideoId: embedVideoIdRef.current,
        embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
          embedSessionRef.current,
        ),
      });
      return;
    }

    if (outcome === "rearm") {
      dispatchEmbedSession({ type: "embed/watchdog/loading-rearm-increment" });
      logPlaybackEmbedWatchdogDebug("watchdog tick: rearm", {
        loadingRearmCount: selectEmbedWatchdogLoadingRearmCount(
          embedSessionRef.current,
        ),
        isPlaybackVideoUiLoading: isPlaybackVideoUiLoadingRef.current,
      });
      armEmbedStartWatchdogRef.current();
      return;
    }

    if (
      !selectEmbedWatchdogSyncProbeAttempted(embedSessionRef.current) &&
      playbackIframeRef.current &&
      resolveEmbedPlaybackIntentActive({
        isPlaying,
        isPlayingRefValue: isPlayingRef.current,
        isPaused: isPausedRef.current,
        pendingPlayFromGesture: pendingPlayFromGestureRef.current,
        awaitingResumeGesture: awaitingResumeGestureRef.current,
      })
    ) {
      dispatchEmbedSession({ type: "embed/watchdog/sync-probe-marked" });
      logPlaybackEmbedWatchdogDebug("watchdog tick: sync probe", {
        recheckMs: EMBED_WATCHDOG_SYNC_PROBE_RECHECK_MS,
      });
      requestYoutubeEmbedPlaybackSync(playbackIframeRef.current);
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
      watchdogVideoId: selectEmbedWatchdogVideoId(embedSessionRef.current),
      embedVideoId: embedVideoIdRef.current,
      embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
        embedSessionRef.current,
      ),
      visibilityState: document.visibilityState,
    });
    embedStartWatchdogRef.current.disarm();
    embedStartWatchdogRef.current.arm(runEmbedUnavailableSkipIfUnconfirmed);
  }, [dispatchEmbedSession, runEmbedUnavailableSkipIfUnconfirmed]);

  armEmbedStartWatchdogRef.current = armEmbedStartWatchdog;

  const scheduleTabVisibleRecoveryAfterVisible = useCallback(() => {
    const nowMs = Date.now();
    const deferWatchdogArm =
      shouldDeferEmbedStartWatchdogUntilAfterTabVisibleRecovery({
        visibilityState: document.visibilityState,
        isPlaying: isPlayingRef.current,
        isPaused: isPausedRef.current,
        embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
          embedSessionRef.current,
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
      embedSessionRef.current,
    );

    embedTabVisibleSyncConfirmTimeoutRef.current = window.setTimeout(() => {
      embedTabVisibleSyncConfirmTimeoutRef.current = null;

      if (
        !shouldHonorTabVisibleRecoveryTimer({
          sessionEpoch: selectTabVisibleRecoveryEpoch(embedSessionRef.current),
          scheduledEpoch,
          dueAtMs: selectTabVisibleSyncConfirmDueAtMs(embedSessionRef.current),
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
        dispatchEmbedSessionRef.current({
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
          sessionEpoch: selectTabVisibleRecoveryEpoch(embedSessionRef.current),
          scheduledEpoch,
          dueAtMs: selectTabVisibleWatchdogArmDueAtMs(embedSessionRef.current),
          expectedDueAtMs: watchdogArmDueAtMs,
        })
      ) {
        return;
      }

      if (document.visibilityState !== "visible") {
        return;
      }

      if (selectEmbedPlaybackConfirmed(embedSessionRef.current)) {
        return;
      }

      if (!isPlayingRef.current || isPausedRef.current) {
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
    const activeEmbedVideoId = embedVideoIdRef.current;

    if (
      shouldRemountYoutubeEmbedAfterEmbedDisabledError({
        errorCode,
        videoId: activeEmbedVideoId,
        attemptedVideoIds: embedSrcRecoveryAttemptedVideoIdsRef.current,
      })
    ) {
      const trimmedVideoId = activeEmbedVideoId?.trim();

      if (trimmedVideoId) {
        embedSrcRecoveryAttemptedVideoIdsRef.current.add(trimmedVideoId);
      }

      embedUnavailableSkipHandlerRef.current.resetDedupe();
      embedStartWatchdogRef.current.disarm();
      clearEmbedWatchdogSyncProbeTimeoutRef.current();
      dispatchEmbedSessionRef.current({ type: "embed/watchdog/clear-target" });
      dispatchEmbedSessionRef.current({ type: "embed/confirm/reset" });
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
      const resolvedVideoId = videoId ?? embedVideoIdRef.current;

      if (
        shouldSuppressEmbedLoadStartedDuringSimilarQueueFetch({
          similarQueueFetchInFlight: similarQueueFetchInFlightRef.current,
          embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
            embedSessionRef.current,
          ),
          resolvedVideoId,
          watchdogVideoId: selectEmbedWatchdogVideoId(embedSessionRef.current),
        })
      ) {
        return;
      }

      if (
        shouldIgnoreConfirmedEmbedLoadStarted({
          embedPlaybackConfirmed: selectEmbedPlaybackConfirmed(
            embedSessionRef.current,
          ),
          resolvedVideoId,
          watchdogVideoId: selectEmbedWatchdogVideoId(embedSessionRef.current),
          committedEmbedVideoId: embedVideoIdRef.current,
        })
      ) {
        return;
      }

      const trimmedResolvedVideoId = resolvedVideoId?.trim() ?? null;
      const priorWatchdogVideoId =
        selectEmbedWatchdogVideoId(embedSessionRef.current)?.trim() ?? null;
      const isNewUploadLoad =
        trimmedResolvedVideoId !== null &&
        priorWatchdogVideoId !== null &&
        priorWatchdogVideoId !== trimmedResolvedVideoId;
      const isFirstUploadLoad =
        trimmedResolvedVideoId !== null && priorWatchdogVideoId === null;
      const deferWatchdogForPendingOverrideStats =
        activeTrackAwaitingStatsOverrideRef.current &&
        matchedActiveVideoIdRef.current === null;

      if (isNewUploadLoad) {
        dockEmbed.resetEmbedProgress();
        syncEmbedPlaybackState();
      }

      if (isNewUploadLoad || isFirstUploadLoad) {
        notifyImperativeEmbedLoadStarted();

        if (trimmedResolvedVideoId) {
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
          !(isPausedRef.current || deferWatchdogForPendingOverrideStats) &&
          trimmedResolvedVideoId &&
          !confirmEmbedPlaybackIfAudible()
        ) {
          armEmbedStartWatchdog();
        }
      } else {
        syncEmbedPlaybackState();
        confirmEmbedPlaybackIfAudible();
        notifyPlaybackVideoPresentationReady();
      }

      if (!(isNewUploadLoad || isFirstUploadLoad)) {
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
      dockEmbed.resetEmbedProgress,
      notifyImperativeEmbedLoadStarted,
      notifyPlaybackVideoPresentationReady,
      syncEmbedPlaybackState,
    ],
  );

  const settleSameUploadQueueAdvance = useCallback(
    (options?: { resetProgressForNewRelease?: boolean }) => {
      if (options?.resetProgressForNewRelease) {
        dockEmbed.resetEmbedProgress();
      } else {
        dockEmbed.releaseStaleEmbedProgressGuard();
      }

      syncEmbedPlaybackState();
      confirmEmbedPlaybackIfAudible();
      notifyPlaybackVideoPresentationReady();
    },
    [
      confirmEmbedPlaybackIfAudible,
      dockEmbed.releaseStaleEmbedProgressGuard,
      dockEmbed.resetEmbedProgress,
      notifyPlaybackVideoPresentationReady,
      syncEmbedPlaybackState,
    ],
  );

  const prepareQueueAdvancePlayback = useCallback(
    (
      item: PlaybackQueueItem | null,
      options?: { forceEmbedReloadAfterUnavailableSkip?: boolean },
    ) => {
      const preparedEmbedVideoId = item
        ? resolveQueueItemEmbedVideoId(item)
        : null;
      const replaySameTrack =
        item !== null &&
        isQueueItemReplayOfActiveSession(item, {
          release: releaseRef.current,
          activeTrackPosition: activeTrackPositionRef.current,
          isReleasePreview: isReleasePreviewRef.current,
          activeVideoId: activeVideoIdRef.current,
        });
      const forceEmbedReload =
        replaySameTrack ||
        (options?.forceEmbedReloadAfterUnavailableSkip ?? false);
      const beginsPlaybackVideoUiLoading = shouldBeginPlaybackVideoUiLoading({
        hasQueueItem: item != null,
        preparedEmbedVideoId,
        activeVideoId: matchedActiveVideoIdRef.current,
        replaySameTrack,
        forceEmbedReload,
      });

      if (
        beginsPlaybackVideoUiLoading &&
        item != null &&
        preparedEmbedVideoId &&
        resolveNeedsPlaybackVideoSwitch({
          preparedEmbedVideoId,
          activeVideoId: resolveCommittedSessionEmbedVideoId({
            matchedActiveVideoId: matchedActiveVideoIdRef.current,
            lastSyncedActiveVideoId: lastSyncedActiveVideoIdRef.current,
            embedVideoId: embedVideoIdRef.current,
          }),
          replaySameTrack,
          forceEmbedReload,
        })
      ) {
        dockEmbed.resetEmbedProgress();
      }

      if (beginsPlaybackVideoUiLoading) {
        beginPlaybackVideoUiLoading();
      }
    },
    [
      beginPlaybackVideoUiLoading,
      dockEmbed.resetEmbedProgress,
      resolveQueueItemEmbedVideoId,
    ],
  );

  const resetPlaybackSkipState = useCallback(() => {
    embedStartWatchdogRef.current.disarm();
    embedUnavailableSkipHandlerRef.current.resetDedupe();
    dispatchEmbedSession({ type: "embed/watchdog/grace-armed" });
    dispatchEmbedSession({ type: "embed/confirm/reset" });
  }, [dispatchEmbedSession]);

  useEffect(() => {
    return () => {
      clearPlayFromGestureRetries();
      embedStartWatchdogRef.current.disarm();
    };
  }, [clearPlayFromGestureRetries]);

  const resetDockEmbedProgress = useCallback(() => {
    dockEmbed.resetEmbedProgress();
    syncEmbedPlaybackState();
  }, [dockEmbed.resetEmbedProgress, syncEmbedPlaybackState]);

  const {
    startPlayback,
    startReleasePreview,
    addToQueue,
    addPreviewToQueue,
    playQueueAtIndex,
    removeFromQueue,
    reorderQueue,
    replaceUpcomingQueue,
    playNext,
    playPrevious,
    stopPlayback,
    clearQueue,
    removeAlbumTracksFromQueue,
  } = useReleasePlaybackQueueActions({
    isPlaybackEmbedMounted,
    resetDockEmbedProgress,
    dispatchSession,
    setNowPlayingQueueItem,
    setPlaybackTrackTitleOverride,
    setShouldAutoplayEmbed,
    setIsPlaybackEmbedMounted,
    setPlaybackVideoTransitionTargetId:
      setPlaybackVideoTransitionTargetIdWithRef,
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
    resetPlaybackSkipState,
    forceEmbedReloadAfterUnavailableSkipRef,
    refs: {
      awaitingResumeGestureRef,
      pendingPlayFromGestureRef,
      shouldRebuildAlbumQueueRef,
      similarQueueModeRef,
      similarQueueGenerationRef,
      extendQueueWithSimilarReleasesRef,
      similarQueueTailToastShownRef,
      queueManuallyExtendedRef,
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
    },
  });

  useReleasePlaybackQueueWarmup({
    queryClient,
    isPlaying,
    queue,
  });

  useReleasePlaybackPendingResolution({
    abortUnresolvedPlayback,
    activeTrackIndex,
    activeVideoId,
    embedVideoId,
    awaitingResumeGestureRef,
    dispatchSession,
    isLoading,
    isPlaying,
    isReleasePreview,
    extendQueueWithSimilarReleases,
    maybeExtendQueueTail,
    upcomingQueueLength: queue.length,
    allReleasesLength: allReleases.length,
    pendingPreviewVideoUri,
    pendingTrackPosition,
    previewVideo,
    release,
    releaseDetailId,
    releaseId,
    setUpcomingQueue,
    shouldRebuildAlbumQueueRef,
    queueManuallyExtendedRef,
    tracks,
    videos,
    activeTrackHasYoutubeOverride,
  });

  const togglePlaybackBase = useReleasePlaybackTransportToggle({
    isPaused,
    dispatchSession,
    playbackIframeRef,
    awaitingResumeGestureRef,
    pendingPlayFromGestureRef,
    schedulePlayFromGestureAttempts,
    clearPlayFromGestureRetries,
  });

  const togglePlayback = useCallback(() => {
    const resumingFromPause = isPaused;

    togglePlaybackBase();

    if (resumingFromPause) {
      if (release) {
        const item = buildCurrentQueueItem({
          release,
          previewVideo,
          activeTrack,
        });

        if (item) {
          recordTrackPlayFromQueueItem(
            item,
            activeVideoIdRef.current ?? embedVideoIdRef.current,
          );
        }
      }

      if (
        selectEmbedWatchdogVideoId(embedSessionRef.current) === null &&
        embedVideoIdRef.current?.trim()
      ) {
        dispatchEmbedSession({
          type: "embed/watchdog/sync-target-video",
          videoId: embedVideoIdRef.current,
        });
      }

      if (!selectEmbedPlaybackConfirmed(embedSessionRef.current)) {
        armEmbedStartWatchdog();
      }

      dockEmbed.releaseStaleEmbedProgressGuard();
      syncEmbedPlaybackState();
      window.setTimeout(() => {
        syncEmbedPlaybackState();
      }, EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);

      return;
    }

    embedStartWatchdogRef.current.disarm();
  }, [
    activeTrack,
    armEmbedStartWatchdog,
    dispatchEmbedSession,
    dockEmbed.releaseStaleEmbedProgressGuard,
    isPaused,
    previewVideo,
    release,
    syncEmbedPlaybackState,
    togglePlaybackBase,
  ]);

  usePersistPlaybackSessionWhilePlaying({
    isPlaying,
    release,
    pendingTrackPosition,
    activeTrackPosition,
    isReleasePreview,
    persistPlaybackSession,
  });

  useRestorePlaybackSessionFromStorage({
    isPlaying,
    isCheckingAuth,
    isAuthenticated,
    fetchingCollection,
    collection,
    allReleases,
    hasMoreCollectionPages,
    hasAttemptedRestoreRef,
    queueManuallyExtendedRef,
    setUpcomingQueue,
    startPlaybackRef,
  });

  const isQueueBuilding = resolveIsQueueBuilding({
    isSimilarQueueLoading,
    pendingTrackPosition,
    releaseId,
    isReleaseDetailLoading: isLoading,
    tracksLength: tracks.length,
  });

  const stateValue = useMemo(
    (): ReleasePlaybackState => ({
      release,
      tracks,
      videos,
      queue,
      autoPlayOnQueueAdd,
      extendQueueWithSimilarReleases,
      activeTrackIndex,
      activeTrackPosition,
      activeTrack,
      activeVideoId,
      embedVideoId,
      playbackVideoId,
      activePlaybackTitle,
      activePlaybackArtist,
      isReleasePreview,
      isPlaying,
      isPaused,
      isMiniPlayerVisible,
      shouldAutoplayEmbed,
      isPlaybackEmbedMounted,
      playbackEmbedRemountNonce,
      isPlaybackReady,
      canPlayPrevious,
      canPlayNext,
      isLoading,
      isQueueBuilding,
      isSimilarQueueLoading,
      queueAutopopulateSource: null,
      isPlaybackVideoLoading,
      isPlaybackVideoTransitionPending,
      isPlaybackDockMuted: dockTransport.playbackDockMuted,
    }),
    [
      release,
      tracks,
      videos,
      queue,
      autoPlayOnQueueAdd,
      extendQueueWithSimilarReleases,
      activeTrackIndex,
      activeTrackPosition,
      activeTrack,
      activeVideoId,
      embedVideoId,
      playbackVideoId,
      activePlaybackTitle,
      activePlaybackArtist,
      isReleasePreview,
      isPlaying,
      isPaused,
      isMiniPlayerVisible,
      shouldAutoplayEmbed,
      isPlaybackEmbedMounted,
      playbackEmbedRemountNonce,
      isPlaybackReady,
      canPlayPrevious,
      canPlayNext,
      isLoading,
      isQueueBuilding,
      isSimilarQueueLoading,
      isPlaybackVideoLoading,
      isPlaybackVideoTransitionPending,
      dockTransport.playbackDockMuted,
    ],
  );

  const actionsValue = useMemo(
    (): ReleasePlaybackActions => ({
      startPlayback,
      startReleasePreview,
      addToQueue,
      addPreviewToQueue,
      removeAlbumTracksFromQueue,
      removeFromQueue,
      reorderQueue,
      replaceUpcomingQueue,
      playQueueAtIndex,
      playNext,
      playPrevious,
      togglePlayback,
      registerPlaybackIframe: dockTransport.registerPlaybackIframe,
      notifyPlaybackIframeLoaded,
      notifyPlaybackVideoLoadStarted,
      notifyPlaybackVideoPresentationReady,
      resumePlaybackFromGesture,
      clearQueue,
      stopPlayback,
      seekPlayback: dockTransport.seekPlayback,
      setPlaybackVolume: dockTransport.setPlaybackVolume,
      togglePlaybackMute: dockTransport.togglePlaybackMute,
    }),
    [
      startPlayback,
      startReleasePreview,
      addToQueue,
      addPreviewToQueue,
      removeAlbumTracksFromQueue,
      removeFromQueue,
      reorderQueue,
      replaceUpcomingQueue,
      playQueueAtIndex,
      playNext,
      playPrevious,
      togglePlayback,
      dockTransport.registerPlaybackIframe,
      notifyPlaybackIframeLoaded,
      notifyPlaybackVideoLoadStarted,
      notifyPlaybackVideoPresentationReady,
      resumePlaybackFromGesture,
      clearQueue,
      stopPlayback,
      dockTransport.seekPlayback,
      dockTransport.setPlaybackVolume,
      dockTransport.togglePlaybackMute,
    ],
  );

  return {
    actionsValue,
    embedProgressValue: dockEmbed.embedProgressValue,
    isMiniPlayerVisible,
    queue,
    stateValue,
  };
};
