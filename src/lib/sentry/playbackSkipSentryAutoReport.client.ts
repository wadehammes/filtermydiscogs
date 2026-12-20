import type { PlaybackSkipCapturePayload } from "src/lib/sentry/buildPlaybackSkipCaptureOptions";
import { logPlaybackEmbedWatchdogDebug } from "src/utils/playbackEmbedWatchdogDebug";
import type { PlaybackEmbedProbeReport } from "src/utils/playbackSkipWatchdogSentryTelemetry";
import { probeYoutubeVideoEmbeddable } from "src/utils/probeYoutubeVideoEmbeddable.client";

export type PlaybackSkipAutoReportDecision = {
  embedProbeResult: PlaybackEmbedProbeReport;
  shouldReport: boolean;
};

export const resolvePlaybackSkipYoutubeVideoId = (
  payload: PlaybackSkipCapturePayload,
): string | null => {
  const details = payload.context;

  return (
    details?.youtubeVideoId?.trim() ||
    details?.userYoutubeOverrideId?.trim() ||
    details?.discogsMatchedYoutubeId?.trim() ||
    null
  );
};

export const resolvePlaybackSkipAutoReportDecision = async (
  payload: PlaybackSkipCapturePayload,
): Promise<PlaybackSkipAutoReportDecision> => {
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
