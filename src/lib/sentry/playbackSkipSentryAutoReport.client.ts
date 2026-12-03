import type { PlaybackSkipCapturePayload } from "src/lib/sentry/buildPlaybackSkipCaptureOptions";
import { logPlaybackEmbedWatchdogDebug } from "src/utils/playbackEmbedWatchdogDebug";
import { probeYoutubeVideoEmbeddable } from "src/utils/probeYoutubeVideoEmbeddable.client";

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

export const shouldAutoReportPlaybackSkipToSentry = async (
  payload: PlaybackSkipCapturePayload,
): Promise<boolean> => {
  const videoId = resolvePlaybackSkipYoutubeVideoId(payload);

  if (!videoId) {
    return true;
  }

  const embeddable = await probeYoutubeVideoEmbeddable(videoId);

  if (embeddable === "not_embeddable") {
    logPlaybackEmbedWatchdogDebug("skip Sentry — embed probe not_embeddable", {
      videoId,
      errorCode: payload.errorCode,
    });
    return false;
  }

  return true;
};
