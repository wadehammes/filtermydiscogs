import { definedProps } from "src/utils/definedProps";
import {
  YOUTUBE_PLAYER_STATE_PAUSED,
  YOUTUBE_PLAYER_STATE_PLAYING,
  type YoutubeInfoDelivery,
} from "src/utils/youtubeIframeEvents";

export const EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS = 400;

export const EMBED_WATCHDOG_SYNC_PROBE_RECHECK_MS =
  EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS + 100;

export const PLAYBACK_EMBED_AUDIBLE_SYNC_POLL_MS = 2500;

export const PLAYBACK_EMBED_INITIAL_PRESENTATION_WATCHDOG_GRACE_MS = 3000;

export const resolvePlaybackEmbedWatchdogDelayMsWithInitialGrace = ({
  baseDelayMs,
  initialPresentationGracePending,
}: {
  baseDelayMs: number;
  initialPresentationGracePending: boolean;
}): number =>
  initialPresentationGracePending
    ? baseDelayMs + PLAYBACK_EMBED_INITIAL_PRESENTATION_WATCHDOG_GRACE_MS
    : baseDelayMs;

export const resolveEmbedPlaybackConfirmGateStartedAtMs = ({
  imperativeEmbedLoadStartedAtMs,
  videoUiLoadingCycleStartedAtMs,
  embedLoadStartedAtMs = null,
}: {
  imperativeEmbedLoadStartedAtMs: number | null;
  videoUiLoadingCycleStartedAtMs: number | null;
  embedLoadStartedAtMs?: number | null;
}): number | null =>
  imperativeEmbedLoadStartedAtMs ??
  videoUiLoadingCycleStartedAtMs ??
  embedLoadStartedAtMs;

export const resolveLastInfoDeliveryCurrentTimeAfterInfo = ({
  previous,
  next,
  embedPlaybackConfirmed,
}: {
  previous: number | undefined;
  next: number;
  embedPlaybackConfirmed: boolean;
}): number => {
  if (embedPlaybackConfirmed || previous === undefined) {
    return next;
  }

  return Math.max(previous, next);
};

export const shouldAcceptEmbedPlayingConfirmation = ({
  embedLoadStartedAtMs,
  nowMs,
  minDelayMs = EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
}: {
  embedLoadStartedAtMs: number | null;
  nowMs: number;
  minDelayMs?: number;
}): boolean => {
  if (embedLoadStartedAtMs === null) {
    return false;
  }

  return nowMs - embedLoadStartedAtMs >= minDelayMs;
};

const evaluateAudibleEmbedPlaybackConfirm = ({
  gateStartedAtMs,
  nowMs,
  transportSessionActive,
  transportPaused,
  playerState,
  infoDeliveryCurrentTime,
  previousInfoDeliveryCurrentTime,
}: {
  gateStartedAtMs: number | null;
  nowMs: number;
  transportSessionActive: boolean;
  transportPaused: boolean;
  playerState?: number;
  infoDeliveryCurrentTime?: number;
  previousInfoDeliveryCurrentTime?: number;
}): boolean => {
  if (!transportSessionActive || transportPaused) {
    return false;
  }

  if (playerState === YOUTUBE_PLAYER_STATE_PAUSED) {
    return false;
  }

  if (gateStartedAtMs === null) {
    return false;
  }

  if (
    !shouldAcceptEmbedPlayingConfirmation({
      embedLoadStartedAtMs: gateStartedAtMs,
      nowMs,
    })
  ) {
    return false;
  }

  if (playerState === YOUTUBE_PLAYER_STATE_PLAYING) {
    return true;
  }

  if (infoDeliveryCurrentTime !== undefined) {
    if (infoDeliveryCurrentTime > 0) {
      return true;
    }

    if (
      previousInfoDeliveryCurrentTime !== undefined &&
      infoDeliveryCurrentTime > previousInfoDeliveryCurrentTime
    ) {
      return true;
    }
  }

  return false;
};

export const shouldConfirmEmbedPlaybackFromAudibleEmbed = ({
  gateStartedAtMs,
  nowMs,
  isPlaying,
  isPaused,
  playerState,
  infoDeliveryCurrentTime,
  previousInfoDeliveryCurrentTime,
}: {
  gateStartedAtMs: number | null;
  nowMs: number;
  isPlaying: boolean;
  isPaused: boolean;
  playerState?: number;
  infoDeliveryCurrentTime?: number;
  previousInfoDeliveryCurrentTime?: number;
}): boolean =>
  evaluateAudibleEmbedPlaybackConfirm({
    gateStartedAtMs,
    nowMs,
    transportSessionActive: isPlaying,
    transportPaused: isPaused,
    ...definedProps({
      playerState,
      infoDeliveryCurrentTime,
      previousInfoDeliveryCurrentTime,
    }),
  });

export const shouldConfirmEmbedPlaybackFromWatchdogProgress = ({
  embedPlaybackConfirmed,
  lastInfoDeliveryCurrentTime,
  isPlaying,
  isPaused,
  imperativeEmbedLoadStartedAtMs,
  videoUiLoadingCycleStartedAtMs = null,
  embedLoadStartedAtMs = null,
  nowMs,
}: {
  embedPlaybackConfirmed: boolean;
  lastInfoDeliveryCurrentTime: number | undefined;
  isPlaying: boolean;
  isPaused: boolean;
  imperativeEmbedLoadStartedAtMs: number | null;
  videoUiLoadingCycleStartedAtMs?: number | null;
  embedLoadStartedAtMs?: number | null;
  nowMs: number;
}): boolean => {
  if (embedPlaybackConfirmed || !isPlaying || isPaused) {
    return false;
  }

  const gateStartedAtMs = resolveEmbedPlaybackConfirmGateStartedAtMs({
    imperativeEmbedLoadStartedAtMs,
    videoUiLoadingCycleStartedAtMs,
    embedLoadStartedAtMs: embedLoadStartedAtMs ?? null,
  });

  if (gateStartedAtMs === null) {
    return false;
  }

  if (
    !shouldAcceptEmbedPlayingConfirmation({
      embedLoadStartedAtMs: gateStartedAtMs,
      nowMs,
    })
  ) {
    return false;
  }

  return (
    typeof lastInfoDeliveryCurrentTime === "number" &&
    lastInfoDeliveryCurrentTime > 0
  );
};

export type PlaybackEmbedConfirmSignal =
  | {
      kind: "audible";
      playerState?: number;
      infoDeliveryCurrentTime?: number;
      previousInfoDeliveryCurrentTime?: number;
    }
  | {
      kind: "info-delivery";
      info: YoutubeInfoDelivery;
      previousCurrentTime?: number;
    }
  | { kind: "watchdog-progress" };

export type TryConfirmPlaybackEmbedFromSignalInput = {
  signal: PlaybackEmbedConfirmSignal;
  imperativeEmbedLoadStartedAtMs: number | null;
  videoUiLoadingCycleStartedAtMs?: number | null;
  embedLoadStartedAtMs?: number | null;
  nowMs: number;
  transportSessionActive: boolean;
  transportPaused: boolean;
  embedPlaybackConfirmed?: boolean;
  lastInfoDeliveryCurrentTime?: number;
};

export const tryConfirmPlaybackEmbedFromSignal = (
  input: TryConfirmPlaybackEmbedFromSignalInput,
): boolean => {
  if (input.signal.kind === "watchdog-progress") {
    return shouldConfirmEmbedPlaybackFromWatchdogProgress({
      embedPlaybackConfirmed: input.embedPlaybackConfirmed ?? false,
      lastInfoDeliveryCurrentTime: input.lastInfoDeliveryCurrentTime,
      isPlaying: input.transportSessionActive,
      isPaused: input.transportPaused,
      imperativeEmbedLoadStartedAtMs: input.imperativeEmbedLoadStartedAtMs,
      videoUiLoadingCycleStartedAtMs:
        input.videoUiLoadingCycleStartedAtMs ?? null,
      embedLoadStartedAtMs: input.embedLoadStartedAtMs ?? null,
      nowMs: input.nowMs,
    });
  }

  const gateStartedAtMs = resolveEmbedPlaybackConfirmGateStartedAtMs({
    imperativeEmbedLoadStartedAtMs: input.imperativeEmbedLoadStartedAtMs,
    videoUiLoadingCycleStartedAtMs:
      input.videoUiLoadingCycleStartedAtMs ?? null,
    embedLoadStartedAtMs: input.embedLoadStartedAtMs ?? null,
  });

  if (input.signal.kind === "info-delivery") {
    return evaluateAudibleEmbedPlaybackConfirm({
      gateStartedAtMs,
      nowMs: input.nowMs,
      transportSessionActive: input.transportSessionActive,
      transportPaused: input.transportPaused,
      ...definedProps({
        playerState: input.signal.info.playerState,
        infoDeliveryCurrentTime: input.signal.info.currentTime,
        previousInfoDeliveryCurrentTime: input.signal.previousCurrentTime,
        lastInfoDeliveryCurrentTime: input.lastInfoDeliveryCurrentTime,
      }),
    });
  }

  return evaluateAudibleEmbedPlaybackConfirm({
    gateStartedAtMs,
    nowMs: input.nowMs,
    transportSessionActive: input.transportSessionActive,
    transportPaused: input.transportPaused,
    ...definedProps({
      playerState: input.signal.playerState,
      infoDeliveryCurrentTime: input.signal.infoDeliveryCurrentTime,
      previousInfoDeliveryCurrentTime:
        input.signal.previousInfoDeliveryCurrentTime,
      lastInfoDeliveryCurrentTime: input.lastInfoDeliveryCurrentTime,
    }),
  });
};

export type PlaybackEmbedHiddenPollContext = {
  transportSessionActive: boolean;
  documentHidden: boolean;
  transportPaused: boolean;
  withinTrackSwitchGrace: boolean;
};

export const selectEmbedPlaybackConfirmed = (
  session: PlaybackEmbedSessionState,
): boolean => session.embedConfirmed;

export const selectShouldRunHiddenTabPlayerStatePoll = (
  context: PlaybackEmbedHiddenPollContext,
): boolean => context.transportSessionActive && context.documentHidden;

export const selectShouldAttemptPlayFromGestureDuringHiddenPoll = (
  context: PlaybackEmbedHiddenPollContext,
): boolean =>
  context.documentHidden &&
  context.withinTrackSwitchGrace &&
  !context.transportPaused;

export type PlaybackEmbedAudibleSyncPollContext = {
  transportSessionActive: boolean;
  transportPaused: boolean;
  videoUiLoading: boolean;
  embedConfirmed: boolean;
  documentHidden: boolean;
};

export const selectShouldRunVisibleTabAudibleSyncPoll = (
  context: PlaybackEmbedAudibleSyncPollContext,
): boolean =>
  context.transportSessionActive &&
  !context.transportPaused &&
  !context.embedConfirmed &&
  !context.documentHidden;

export type PlaybackEmbedProgressSyncPollContext = {
  transportSessionActive: boolean;
  transportPaused: boolean;
  documentHidden: boolean;
};

export const selectShouldRunVisibleTabPlaybackProgressSyncPoll = (
  context: PlaybackEmbedProgressSyncPollContext,
): boolean =>
  context.transportSessionActive &&
  !context.transportPaused &&
  !context.documentHidden;

export type PlaybackEmbedSessionState = {
  loadVideoId: string | null;
  loadGeneration: number;
  loadStartedAtMs: number | null;
  embedConfirmed: boolean;
  videoUiLoading: boolean;
  imperativeLoadStartedAtMs: number | null;
  videoUiLoadingCycleStartedAtMs: number | null;
  loadingTargetVideoId: string | null;
  trackSwitchGraceUntilMs: number | null;
  watchdogVideoId: string | null;
  watchdogArmedDelayMs: number | null;
  watchdogSyncProbeAttempted: boolean;
  watchdogLoadingRearmCount: number;
  watchdogInitialPresentationGracePending: boolean;
  tabVisibleRecoveryEpoch: number;
  tabVisibleSyncConfirmDueAtMs: number | null;
  tabVisibleWatchdogArmDueAtMs: number | null;
};

export const initialPlaybackEmbedSessionState: PlaybackEmbedSessionState = {
  loadVideoId: null,
  loadGeneration: 0,
  loadStartedAtMs: null,
  embedConfirmed: false,
  videoUiLoading: false,
  imperativeLoadStartedAtMs: null,
  videoUiLoadingCycleStartedAtMs: null,
  loadingTargetVideoId: null,
  trackSwitchGraceUntilMs: null,
  watchdogVideoId: null,
  watchdogArmedDelayMs: null,
  watchdogSyncProbeAttempted: false,
  watchdogLoadingRearmCount: 0,
  watchdogInitialPresentationGracePending: true,
  tabVisibleRecoveryEpoch: 0,
  tabVisibleSyncConfirmDueAtMs: null,
  tabVisibleWatchdogArmDueAtMs: null,
};

export const selectEmbedWatchdogVideoId = (
  session: PlaybackEmbedSessionState,
): string | null => session.watchdogVideoId;

export const selectEmbedWatchdogArmedDelayMs = (
  session: PlaybackEmbedSessionState,
): number | null => session.watchdogArmedDelayMs;

export const selectEmbedWatchdogSyncProbeAttempted = (
  session: PlaybackEmbedSessionState,
): boolean => session.watchdogSyncProbeAttempted;

export const selectEmbedWatchdogLoadingRearmCount = (
  session: PlaybackEmbedSessionState,
): number => session.watchdogLoadingRearmCount;

export const selectEmbedWatchdogInitialPresentationGracePending = (
  session: PlaybackEmbedSessionState,
): boolean => session.watchdogInitialPresentationGracePending;

export const selectTabVisibleRecoveryEpoch = (
  session: PlaybackEmbedSessionState,
): number => session.tabVisibleRecoveryEpoch;

export const selectTabVisibleSyncConfirmDueAtMs = (
  session: PlaybackEmbedSessionState,
): number | null => session.tabVisibleSyncConfirmDueAtMs;

export const selectTabVisibleWatchdogArmDueAtMs = (
  session: PlaybackEmbedSessionState,
): number | null => session.tabVisibleWatchdogArmDueAtMs;

export type PlaybackEmbedSessionEvent =
  | { type: "embed/session/reset" }
  | { type: "embed/load/started"; videoId: string; nowMs: number }
  | { type: "embed/load/confirmed"; videoId: string }
  | { type: "embed/playback/confirmed" }
  | { type: "embed/confirm/reset" }
  | { type: "embed/imperative-load/started"; nowMs: number }
  | { type: "embed/ui-loading/began"; nowMs: number; targetVideoId?: string }
  | { type: "embed/ui-loading/target-set"; targetVideoId: string | null }
  | { type: "embed/ui-loading/cleared" }
  | { type: "embed/ui-loading/spinner-cleared" }
  | { type: "embed/track-switch-grace/marked"; untilMs: number }
  | { type: "embed/watchdog/prepare-load"; videoId: string | null }
  | { type: "embed/watchdog/armed"; delayMs: number }
  | { type: "embed/watchdog/sync-probe-marked" }
  | { type: "embed/watchdog/loading-rearm-increment" }
  | { type: "embed/watchdog/confirm-cleanup" }
  | { type: "embed/watchdog/grace-consumed" }
  | { type: "embed/watchdog/grace-armed" }
  | { type: "embed/watchdog/sync-target-video"; videoId: string | null }
  | { type: "embed/watchdog/clear-target" }
  | { type: "embed/tab-visible/document-hidden" }
  | {
      type: "embed/tab-visible/recovery-scheduled";
      syncConfirmDueAtMs: number;
      watchdogArmDueAtMs: number | null;
    }
  | { type: "embed/tab-visible/schedules-cleared" };

export const reducePlaybackEmbedSession = (
  state: PlaybackEmbedSessionState,
  event: PlaybackEmbedSessionEvent,
): PlaybackEmbedSessionState => {
  switch (event.type) {
    case "embed/session/reset":
      return initialPlaybackEmbedSessionState;

    case "embed/load/started": {
      const sameVideo =
        state.loadVideoId === event.videoId && state.loadGeneration > 0;

      if (sameVideo) {
        return {
          ...state,
          loadStartedAtMs: event.nowMs,
        };
      }

      return {
        ...state,
        loadVideoId: event.videoId,
        loadGeneration: state.loadGeneration + 1,
        loadStartedAtMs: event.nowMs,
        embedConfirmed: false,
        watchdogSyncProbeAttempted: false,
        watchdogLoadingRearmCount: 0,
      };
    }

    case "embed/load/confirmed": {
      if (!state.loadVideoId || state.loadVideoId !== event.videoId) {
        return state;
      }

      return {
        ...state,
        embedConfirmed: true,
      };
    }

    case "embed/playback/confirmed":
      return {
        ...state,
        embedConfirmed: true,
      };

    case "embed/confirm/reset":
      return {
        ...state,
        embedConfirmed: false,
      };

    case "embed/imperative-load/started":
      return {
        ...state,
        imperativeLoadStartedAtMs: event.nowMs,
        embedConfirmed: false,
      };

    case "embed/ui-loading/began":
      return {
        ...state,
        videoUiLoading: true,
        videoUiLoadingCycleStartedAtMs: event.nowMs,
        loadingTargetVideoId: event.targetVideoId ?? null,
      };

    case "embed/ui-loading/target-set":
      return {
        ...state,
        loadingTargetVideoId: event.targetVideoId,
      };

    case "embed/ui-loading/cleared":
      return {
        ...state,
        videoUiLoading: false,
        loadingTargetVideoId: null,
        imperativeLoadStartedAtMs: null,
        videoUiLoadingCycleStartedAtMs: null,
      };

    case "embed/ui-loading/spinner-cleared":
      return {
        ...state,
        videoUiLoading: false,
        loadingTargetVideoId: null,
      };

    case "embed/track-switch-grace/marked":
      return {
        ...state,
        trackSwitchGraceUntilMs: event.untilMs,
      };

    case "embed/watchdog/prepare-load":
      return {
        ...state,
        watchdogVideoId: event.videoId,
        watchdogSyncProbeAttempted: false,
        watchdogLoadingRearmCount: 0,
        watchdogInitialPresentationGracePending: true,
        watchdogArmedDelayMs: null,
      };

    case "embed/watchdog/armed":
      return {
        ...state,
        watchdogArmedDelayMs: event.delayMs,
      };

    case "embed/watchdog/sync-probe-marked":
      return {
        ...state,
        watchdogSyncProbeAttempted: true,
      };

    case "embed/watchdog/loading-rearm-increment":
      return {
        ...state,
        watchdogLoadingRearmCount: state.watchdogLoadingRearmCount + 1,
      };

    case "embed/watchdog/confirm-cleanup":
      return {
        ...state,
        watchdogSyncProbeAttempted: false,
        watchdogLoadingRearmCount: 0,
        watchdogArmedDelayMs: null,
      };

    case "embed/watchdog/grace-consumed":
      return {
        ...state,
        watchdogInitialPresentationGracePending: false,
      };

    case "embed/watchdog/grace-armed":
      return {
        ...state,
        watchdogInitialPresentationGracePending: true,
      };

    case "embed/watchdog/sync-target-video":
      return {
        ...state,
        watchdogVideoId: event.videoId,
      };

    case "embed/watchdog/clear-target":
      return {
        ...state,
        watchdogVideoId: null,
      };

    case "embed/tab-visible/document-hidden":
      return {
        ...state,
        tabVisibleRecoveryEpoch: state.tabVisibleRecoveryEpoch + 1,
        tabVisibleSyncConfirmDueAtMs: null,
        tabVisibleWatchdogArmDueAtMs: null,
      };

    case "embed/tab-visible/recovery-scheduled":
      return {
        ...state,
        tabVisibleRecoveryEpoch: state.tabVisibleRecoveryEpoch + 1,
        tabVisibleSyncConfirmDueAtMs: event.syncConfirmDueAtMs,
        tabVisibleWatchdogArmDueAtMs: event.watchdogArmDueAtMs,
      };

    case "embed/tab-visible/schedules-cleared":
      return {
        ...state,
        tabVisibleSyncConfirmDueAtMs: null,
        tabVisibleWatchdogArmDueAtMs: null,
      };

    default: {
      const _exhaustive: never = event;
      return state;
    }
  }
};
