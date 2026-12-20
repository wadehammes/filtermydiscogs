import type { PlaybackSkipCapturePayload } from "src/lib/sentry/buildPlaybackSkipCaptureOptions";
import { resolvePlaybackSkipYoutubeIdFromDetails } from "src/lib/sentry/buildPlaybackSkipSentryEvent";
import type { PlaybackEmbedProbeReport } from "src/lib/sentry/playbackSkipSentryDetails.types";
import { resolvePlaybackSkipSource } from "src/lib/sentry/playbackSkipSentrySource";
import { logPlaybackEmbedWatchdogDebug } from "src/utils/playbackEmbedWatchdogDebug";
import { probeYoutubeVideoEmbeddable } from "src/utils/probeYoutubeVideoEmbeddable.client";

export type PlaybackSkipAutoReportDecision = {
  embedProbeResult: PlaybackEmbedProbeReport;
  shouldReport: boolean;
};

export const resolvePlaybackSkipYoutubeVideoId = (
  payload: PlaybackSkipCapturePayload,
): string | null => resolvePlaybackSkipYoutubeIdFromDetails(payload.context);

export const resolvePlaybackSkipAutoReportDecision = async (
  payload: PlaybackSkipCapturePayload,
): Promise<PlaybackSkipAutoReportDecision> => {
  if (
    resolvePlaybackSkipSource(payload.errorCode) === "watchdog" &&
    payload.context?.documentHidden === true
  ) {
    logPlaybackEmbedWatchdogDebug("skip Sentry — hidden tab watchdog", {
      errorCode: payload.errorCode,
    });
    return { shouldReport: false, embedProbeResult: "unknown" };
  }

  const videoId = resolvePlaybackSkipYoutubeVideoId(payload);

  if (!videoId) {
    return { shouldReport: true, embedProbeResult: "skipped_no_video_id" };
  }

  const embeddable = await probeYoutubeVideoEmbeddable(videoId);

  if (embeddable === "not_embeddable") {
    logPlaybackEmbedWatchdogDebug("skip Sentry — embed probe not_embeddable", {
      videoId,
      errorCode: payload.errorCode,
    });
    return { shouldReport: false, embedProbeResult: "not_embeddable" };
  }

  return { shouldReport: true, embedProbeResult: embeddable };
};

export const shouldAutoReportPlaybackSkipToSentry = async (
  payload: PlaybackSkipCapturePayload,
): Promise<boolean> => {
  const decision = await resolvePlaybackSkipAutoReportDecision(payload);
  return decision.shouldReport;
};
