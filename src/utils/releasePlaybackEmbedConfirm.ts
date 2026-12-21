import { definedProps } from "src/utils/definedProps";
import { tryConfirmPlaybackEmbedFromSignal } from "src/utils/playbackEmbedSession";
import { shouldAllowAudibleEmbedPlaybackConfirm } from "src/utils/releasePlaybackActivePresentation";

export {
  EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
  EMBED_WATCHDOG_SYNC_PROBE_RECHECK_MS,
  PLAYBACK_EMBED_AUDIBLE_SYNC_POLL_MS,
  PLAYBACK_EMBED_INITIAL_PRESENTATION_WATCHDOG_GRACE_MS,
  resolveEmbedPlaybackConfirmGateStartedAtMs,
  resolvePlaybackEmbedWatchdogDelayMsWithInitialGrace,
  shouldAcceptEmbedPlayingConfirmation,
  shouldConfirmEmbedPlaybackFromAudibleEmbed,
  shouldConfirmEmbedPlaybackFromWatchdogProgress,
} from "src/utils/playbackEmbedSession";

export type AudibleEmbedPlaybackConfirmAlignmentInput = {
  isPlaybackVideoUiLoading: boolean;
  loadingTargetVideoId: string | null;
  activeVideoId: string | null;
  embedVideoId: string | null;
  transitionTargetVideoId: string | null;
  watchdogVideoId: string | null;
  matchedActiveVideoId?: string | null;
  lastInfoDeliveryCurrentTime?: number;
};

export type TryAllowAudibleEmbedPlaybackConfirmInput = {
  imperativeEmbedLoadStartedAtMs: number | null;
  videoUiLoadingCycleStartedAtMs: number | null;
  nowMs: number;
  transportSessionActive: boolean;
  transportPaused: boolean;
  includeWatchdogProgressSignal?: boolean;
  audibleSignal?: {
    playerState?: number;
    infoDeliveryCurrentTime?: number;
    previousInfoDeliveryCurrentTime?: number;
  };
} & AudibleEmbedPlaybackConfirmAlignmentInput;

export const tryAllowAudibleEmbedPlaybackConfirm = (
  input: TryAllowAudibleEmbedPlaybackConfirmInput,
): boolean => {
  const confirmTimingInput = {
    imperativeEmbedLoadStartedAtMs: input.imperativeEmbedLoadStartedAtMs,
    videoUiLoadingCycleStartedAtMs: input.videoUiLoadingCycleStartedAtMs,
    nowMs: input.nowMs,
    transportSessionActive: input.transportSessionActive,
    transportPaused: input.transportPaused,
    ...definedProps({
      lastInfoDeliveryCurrentTime: input.lastInfoDeliveryCurrentTime,
    }),
  };

  const audibleExtras = input.audibleSignal ?? {};

  const signalConfirmed =
    tryConfirmPlaybackEmbedFromSignal({
      ...confirmTimingInput,
      signal: {
        kind: "audible",
        ...definedProps({
          playerState: audibleExtras.playerState,
          infoDeliveryCurrentTime: audibleExtras.infoDeliveryCurrentTime,
          previousInfoDeliveryCurrentTime:
            audibleExtras.previousInfoDeliveryCurrentTime,
        }),
      },
    }) ||
    (input.includeWatchdogProgressSignal === true &&
      tryConfirmPlaybackEmbedFromSignal({
        ...confirmTimingInput,
        signal: { kind: "watchdog-progress" },
        embedPlaybackConfirmed: false,
      }));

  return shouldAllowAudibleEmbedPlaybackConfirm({
    signalConfirmed: Boolean(signalConfirmed),
    isPlaybackVideoUiLoading: input.isPlaybackVideoUiLoading,
    loadingTargetVideoId: input.loadingTargetVideoId,
    activeVideoId: input.activeVideoId,
    embedVideoId: input.embedVideoId,
    transitionTargetVideoId: input.transitionTargetVideoId,
    watchdogVideoId: input.watchdogVideoId,
    ...definedProps({
      matchedActiveVideoId: input.matchedActiveVideoId,
      lastInfoDeliveryCurrentTime: input.lastInfoDeliveryCurrentTime,
    }),
  });
};

export const resolveEmbedPlaybackIntentActive = ({
  isPlaying,
  isPlayingRefValue,
  isPaused,
  pendingPlayFromGesture,
  awaitingResumeGesture,
}: {
  isPlaying: boolean;
  isPlayingRefValue: boolean;
  isPaused: boolean;
  pendingPlayFromGesture: boolean;
  awaitingResumeGesture: boolean;
}): boolean => {
  if (isPaused || awaitingResumeGesture) {
    return false;
  }

  return isPlaying || isPlayingRefValue || pendingPlayFromGesture;
};

export type EmbedPlaybackIntentInput = {
  isPlaying: boolean;
  isPlayingRefValue: boolean;
  isPaused: boolean;
  pendingPlayFromGesture: boolean;
  awaitingResumeGesture: boolean;
};

export const resolveAudibleEmbedConfirmTransport = (
  input: EmbedPlaybackIntentInput,
): {
  playbackIntentActive: boolean;
  transportSessionActive: boolean;
} => {
  const playbackIntentActive = resolveEmbedPlaybackIntentActive(input);

  return {
    playbackIntentActive,
    transportSessionActive: playbackIntentActive,
  };
};
