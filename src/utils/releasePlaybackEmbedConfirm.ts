import { definedProps } from "src/utils/definedProps";
import { tryConfirmPlaybackEmbedFromSignal } from "src/utils/playbackEmbedSession";
import { shouldAllowAudibleEmbedPlaybackConfirm } from "src/utils/releasePlaybackActivePresentation";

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
  embedLoadStartedAtMs?: number | null;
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
    embedLoadStartedAtMs: input.embedLoadStartedAtMs ?? null,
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
