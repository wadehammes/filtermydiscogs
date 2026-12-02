import { PLAYBACK_EMBED_UNAVAILABLE_FALLBACK } from "src/constants/playbackEmbedErrorCodes";
import type { PlaybackSkipCapturePayload } from "src/lib/sentry/buildPlaybackSkipCaptureOptions";
import type { PlaybackSkipSentryDetails } from "src/lib/sentry/buildPlaybackSkipSentryEvent";
import { reportPlaybackSkipToSentry } from "src/lib/sentry/reportPlaybackSkip";
import { definedProps } from "src/utils/definedProps";
import { logPlaybackEmbedWatchdogDebug } from "src/utils/playbackEmbedWatchdogDebug";
import type { PlaybackSkipLogEntry } from "src/utils/playbackSkippedTrackLog";
import {
  playbackSkipLogDedupeKey,
  resolveYoutubeEmbedErrorReason,
} from "src/utils/playbackSkippedTrackLog";

export { PLAYBACK_EMBED_UNAVAILABLE_FALLBACK } from "src/constants/playbackEmbedErrorCodes";

export const resolvePlaybackEmbedUnavailableReason = (
  errorCode: number,
): string => {
  if (errorCode === PLAYBACK_EMBED_UNAVAILABLE_FALLBACK) {
    return "Private, removed, blocked, or still loading";
  }

  return resolveYoutubeEmbedErrorReason(errorCode);
};

export const createPlaybackEmbedUnavailableSkipHandler = ({
  appendSkip,
  resolveSkipDisplay,
  resolveSkipContext,
  isSkipAllowed,
  onBeforeSkip,
  reportSkip = reportPlaybackSkipToSentry,
}: {
  appendSkip: (entry: PlaybackSkipLogEntry, onSkip: () => void) => void;
  resolveSkipDisplay: () => Pick<PlaybackSkipLogEntry, "trackLabel">;
  resolveSkipContext?: () => PlaybackSkipSentryDetails;
  isSkipAllowed: () => boolean;
  onBeforeSkip?: () => void;
  reportSkip?: (payload: PlaybackSkipCapturePayload) => void | Promise<void>;
}) => {
  let lastDedupeKey: string | null = null;

  return {
    handleFailure: (errorCode: number, playNext: () => void) => {
      if (!isSkipAllowed()) {
        logPlaybackEmbedWatchdogDebug("unavailable skip blocked", {
          errorCode,
          isSkipAllowed: false,
        });
        return;
      }

      const display = resolveSkipDisplay();
      const reason = resolvePlaybackEmbedUnavailableReason(errorCode);
      const dedupeKey = playbackSkipLogDedupeKey(display);

      if (lastDedupeKey === dedupeKey) {
        logPlaybackEmbedWatchdogDebug("unavailable skip deduped", {
          errorCode,
          dedupeKey,
        });
        return;
      }

      lastDedupeKey = dedupeKey;
      onBeforeSkip?.();

      const skipContext = resolveSkipContext?.();

      void reportSkip(
        definedProps({
          errorCode,
          trackLabel: display.trackLabel,
          reason,
          context: skipContext,
        }),
      );

      logPlaybackEmbedWatchdogDebug("unavailable skip append", {
        errorCode,
        reason,
        trackLabel: display.trackLabel,
      });

      appendSkip(
        definedProps({
          ...display,
          reason,
          errorCode,
          context: skipContext,
        }),
        () => {
          lastDedupeKey = null;
          playNext();
        },
      );
    },
    resetDedupe: () => {
      lastDedupeKey = null;
    },
  };
};
