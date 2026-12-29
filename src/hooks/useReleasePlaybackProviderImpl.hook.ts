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
import {
  type PlaybackEmbedYoutubeSyncBridge,
  type UsePlaybackEmbedOrchestrationRefs,
  usePlaybackEmbedOrchestration,
} from "src/hooks/usePlaybackEmbedOrchestration.hook";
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
  type SimilarQueueMode,
  useReleasePlaybackSimilarQueue,
} from "src/hooks/useReleasePlaybackSimilarQueue.hook";
import { useReleasePlaybackTransportToggle } from "src/hooks/useReleasePlaybackTransportToggle.hook";
import { useReleasePlaybackYoutubeEmbed } from "src/hooks/useReleasePlaybackYoutubeEmbed.hook";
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
import {
  EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
  initialPlaybackEmbedSessionState,
  type PlaybackEmbedSessionEvent,
  selectEmbedPlaybackConfirmed,
  selectEmbedWatchdogArmedDelayMs,
  selectEmbedWatchdogLoadingRearmCount,
  selectEmbedWatchdogSyncProbeAttempted,
  selectEmbedWatchdogVideoId,
} from "src/utils/playbackEmbedSession";
import {
  classifyNetworkConnectionQuality,
  getNavigatorNetworkInformation,
} from "src/utils/playbackEmbedStartWatchdog";
import { buildCurrentQueueItem } from "src/utils/playbackQueue";
import {
  isQueueItemTrackTitlePlaceholder,
  resolvePlaybackPresentationFromQueueItem,
} from "src/utils/playbackQueuePresentation";
import {
  getSessionRelease,
  initialPlaybackSessionState,
  playbackSessionReducer,
  selectIsMiniPlayerVisible,
  selectIsPaused,
  selectIsPlaying,
} from "src/utils/playbackSessionState";
import { appendPlaybackSkipAndSchedule } from "src/utils/playbackSkippedTrackToast";
import {
  resolvePlaybackSkipSurfaceForSentry,
  resolvePlaybackSkipWatchdogTelemetry,
} from "src/utils/playbackSkipWatchdogSentryTelemetry";
import {
  resolveActivePlaybackTitle,
  resolveActivePlaybackTrackTitle,
  resolveActivePlaybackVideo,
  resolveActiveTrackPosition,
  resolveActiveVideoId,
  resolveDockPlaybackVideoId,
  resolveIsDockProgressChromeVisible,
  resolveIsPlaybackReady,
  resolvePresentationActiveVideoId,
  shouldClearPlaybackVideoTransition,
} from "src/utils/releasePlaybackActivePresentation";
import { createPlaybackEndedAdvanceHandler } from "src/utils/releasePlaybackEndedAdvance";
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
  const [embedUiLoadingTargetVideoId, setEmbedUiLoadingTargetVideoId] =
    useState<string | null>(null);
  const [playbackTrackTitleOverride, setPlaybackTrackTitleOverride] = useState<
    string | null
  >(null);
  const [nowPlayingQueueItem, setNowPlayingQueueItem] =
    useState<PlaybackQueueItem | null>(null);
  const [playbackDockTargetVideoId, setPlaybackDockTargetVideoId] = useState<
    string | null
  >(null);
  const isPlaybackVideoUiLoadingRef = useRef(false);
  const playbackVideoTransitionTargetIdRef = useRef<string | null>(null);
  const playbackVideoUiLoadingTargetVideoIdRef = useRef<string | null>(null);
  const playbackVideoUiLoadingEmbedLoadStartedAtMsRef = useRef<number | null>(
    null,
  );
  const playbackEmbedLoadStartedAtMsRef = useRef<number | null>(null);
  const playbackVideoUiLoadingCycleStartedAtMsRef = useRef<number | null>(null);
  const activeVideoIdRef = useRef<string | null>(null);
  const activeTrackPositionRef = useRef<string | null>(null);
  const isReleasePreviewRef = useRef(false);
  const hasAttemptedRestoreRef = useRef(false);
  const awaitingResumeGestureRef = useRef(false);
  const pendingPlayFromGestureRef = useRef(false);
  const shouldRebuildAlbumQueueRef = useRef(false);
  const [albumQueueRebuildNonce, setAlbumQueueRebuildNonce] = useState(0);
  const bumpAlbumQueueRebuildNonce = useCallback(() => {
    setAlbumQueueRebuildNonce((currentNonce) => currentNonce + 1);
  }, []);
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
      playbackEmbedLoadStartedAtMs: playbackEmbedLoadStartedAtMsRef,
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
      setEmbedUiLoadingTargetVideoId(next.loadingTargetVideoId);
    },
    [embedSessionRefTargets],
  );
  dispatchEmbedSessionRef.current = dispatchEmbedSession;
  const resetEmbedSession = useCallback(() => {
    const next = applyPlaybackEmbedSessionEvent(
      embedSessionRef,
      { type: "embed/session/reset" },
      embedSessionRefTargets,
    );
    setIsPlaybackVideoUiLoading(next.videoUiLoading);
    setEmbedUiLoadingTargetVideoId(next.loadingTargetVideoId);
  }, [embedSessionRefTargets]);
  const setPlaybackVideoTransitionTargetIdRef = useRef<
    (videoId: string | null) => void
  >(() => undefined);
  const playbackSkipSurfaceRef = useRef<PlaybackSkipSurface>("unknown");
  const lastInfoDeliveryCurrentTimeRef = useRef<number | undefined>(undefined);
  const lastYoutubeEmbedPlayerStateRef = useRef<number | undefined>(undefined);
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
      resolveDockPlaybackVideoId({
        playbackDockTargetVideoId,
        transitionTargetVideoId: playbackVideoTransitionTargetId,
        pendingTrackPosition,
        pendingPreviewVideoUri,
        embedVideoId,
        activeVideoId,
        nowPlayingYoutubeVideoId: nowPlayingQueueItem?.youtubeVideoId ?? null,
        playbackVideoUiLoadingTargetId: embedUiLoadingTargetVideoId,
      }),
    [
      activeVideoId,
      embedUiLoadingTargetVideoId,
      embedVideoId,
      nowPlayingQueueItem,
      pendingPreviewVideoUri,
      pendingTrackPosition,
      playbackDockTargetVideoId,
      playbackVideoTransitionTargetId,
    ],
  );

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const candidate =
      nowPlayingQueueItem?.youtubeVideoId?.trim() ?? activeVideoId?.trim();

    if (!candidate) {
      return;
    }

    if (playbackDockTargetVideoId?.trim() === candidate) {
      return;
    }

    setPlaybackDockTargetVideoId(candidate);
  }, [
    activeVideoId,
    isPlaying,
    nowPlayingQueueItem,
    playbackDockTargetVideoId,
  ]);

  const isDockProgressChromeVisible = resolveIsDockProgressChromeVisible({
    isMiniPlayerVisible,
    playbackVideoId,
  });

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

  const playbackEmbedOrchestrationRefs = useMemo(
    (): UsePlaybackEmbedOrchestrationRefs => ({
      activeTrackAwaitingStatsOverrideRef,
      activeTrackIndexRef,
      activeTrackPositionRef,
      activeVideoIdRef,
      awaitingResumeGestureRef,
      clearPlayFromGestureRetriesRef,
      dispatchEmbedSessionRef,
      embedSessionRef,
      embedSrcRecoveryAttemptedVideoIdsRef,
      embedVideoIdRef,
      isPausedRef,
      isPlaybackVideoUiLoadingRef,
      isPlayingRef,
      isReleasePreviewRef,
      lastInfoDeliveryCurrentTimeRef,
      lastYoutubeEmbedPlayerStateRef,
      playbackEmbedLoadStartedAtMsRef,
      lastSyncedActiveVideoIdRef,
      matchedActiveVideoIdRef,
      pendingPlayFromGestureRef,
      playbackHistoryRef,
      playbackIframeRef,
      playbackSkipSurfaceRef,
      playbackVideoTransitionTargetIdRef,
      playbackVideoUiLoadingCycleStartedAtMsRef,
      playbackVideoUiLoadingEmbedLoadStartedAtMsRef,
      playbackVideoUiLoadingTargetVideoIdRef,
      previewVideoRef,
      queueRef,
      releaseRef,
      similarQueueFetchInFlightRef,
      tracksRef,
    }),
    [],
  );

  const youtubeSyncBridgeRef = useRef<PlaybackEmbedYoutubeSyncBridge>({
    notifyImperativeEmbedLoadStarted: () => undefined,
    syncEmbedPlaybackState: () => undefined,
  });
  const resolveQueueItemEmbedVideoIdRef = useRef<
    (item: PlaybackQueueItem) => string | null
  >(() => null);

  const {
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
  } = usePlaybackEmbedOrchestration({
    clearPlaybackVideoUiLoading,
    clearPlaybackVideoUiLoadingSpinnerOnly,
    dispatchEmbedSession,
    dockResetEmbedProgress: dockEmbed.resetEmbedProgress,
    dockReleaseStaleEmbedProgressGuard:
      dockEmbed.releaseStaleEmbedProgressGuard,
    isPlaybackVideoUiLoading,
    isPlaying,
    onAppendPlaybackSkip: appendPlaybackSkipAndSchedule,
    playNextRef,
    refs: playbackEmbedOrchestrationRefs,
    resolveQueueItemEmbedVideoIdRef: resolveQueueItemEmbedVideoIdRef,
    setPlaybackEmbedRemountNonce,
    setPlaybackVideoTransitionTargetIdRef,
    youtubeSyncBridgeRef,
  });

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
      playbackEmbedLoadStartedAtMsRef,
      embedSessionRef,
      similarQueueFetchInFlightRef,
      playFromGestureRetryTimeoutsRef,
      lastInfoDeliveryCurrentTimeRef,
      lastYoutubeEmbedPlayerStateRef,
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
    beginPlaybackVideoUiLoading,
    setPlaybackVideoUiLoadingTargetId,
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

  resolveQueueItemEmbedVideoIdRef.current = resolveQueueItemEmbedVideoId;
  youtubeSyncBridgeRef.current = {
    notifyImperativeEmbedLoadStarted,
    syncEmbedPlaybackState,
  };

  const dockTransport = useReleasePlaybackProviderDockTransport({
    playbackIframeRef,
    lastInfoDeliveryCurrentTimeRef,
    registerPlaybackIframeBase,
    embedProgress: dockEmbed.embedProgress,
    applyLocalSeekSeconds: dockEmbed.applyLocalSeekSeconds,
    isPlaybackReady,
  });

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
    setPlaybackDockTargetVideoId,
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
    bumpAlbumQueueRebuildNonce,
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
      embedSessionRef,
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
    playbackDockTargetVideoId,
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
    albumQueueRebuildNonce,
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
    embedStartWatchdogRef.current.disarm,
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
      pendingTrackPosition,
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
      isDockProgressChromeVisible,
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
      pendingTrackPosition,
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
      isDockProgressChromeVisible,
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
