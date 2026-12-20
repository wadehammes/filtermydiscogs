import type {
  InfoDeliveryCurrentTimeBucket,
  PlaybackEmbedProbeReport,
  PlaybackQueueLengthBucket,
  PlaybackSkipSurface,
  PlaybackSkipYoutubeIdSource,
  PlaybackWatchdogSkipKind,
} from "src/lib/sentry/playbackSkipSentryDetails.types";
import type { PlaybackSkipSource } from "src/lib/sentry/playbackSkipSentrySource";
import type { PlaybackEmbedConnectionQuality } from "src/utils/playbackEmbedStartWatchdog";

export type PlaybackSkipSentryDetails = {
  artist?: string;
  confirmGateMissingAtSkip?: boolean;
  connectionQuality?: PlaybackEmbedConnectionQuality;
  discogsMatchedYoutubeId?: string | null;
  documentHidden?: boolean;
  embedConfirmed?: boolean;
  embedProbeResult?: PlaybackEmbedProbeReport;
  embedWatchdogLoadingRearmCount?: number;
  firstPlayFromIdle?: boolean;
  infoDeliveryCurrentTimeBucket?: InfoDeliveryCurrentTimeBucket;
  instanceId?: string;
  isPreviewVideo?: boolean;
  loadGeneration?: number;
  loadingTargetVideoId?: string | null;
  msSinceImperativeLoadStarted?: number;
  msSinceLoadStarted?: number;
  msSinceVideoUiLoadingCycleStarted?: number;
  pendingPlayFromGesture?: boolean;
  playbackSurface?: PlaybackSkipSurface;
  previewVideoTitle?: string;
  priorUnavailableSkipInSession?: boolean;
  publicPlaylistId?: string;
  queueLengthBucket?: PlaybackQueueLengthBucket;
  releaseId?: number;
  releaseTitle?: string;
  similarTailLoading?: boolean;
  skipReportIndex?: number;
  skipReportSessionId?: string;
  syncProbeAttemptedBeforeSkip?: boolean;
  trackKey?: string;
  trackPosition?: string;
  trackTitle?: string;
  userYoutubeOverrideId?: string | null;
  videoUiLoading?: boolean;
  watchdogMs?: number;
  watchdogSkipKind?: PlaybackWatchdogSkipKind;
  withinTrackSwitchGrace?: boolean;
  youtubeIdSource?: PlaybackSkipYoutubeIdSource;
  youtubeVideoId?: string | null;
};

export const resolvePlaybackSkipHeadline = (
  source: PlaybackSkipSource,
  connectionQuality?: string,
): string => {
  if (source === "watchdog") {
    if (connectionQuality === "slow") {
      return "Embed Load Watchdog (Slow Network)";
    }

    return "Embed Load Watchdog";
  }

  if (source === "public_report") {
    return "Public playback video report";
  }

  return "YouTube Embed Error";
};

const resolvePlaybackSkipYoutubeId = (
  details?: PlaybackSkipSentryDetails,
): string | null =>
  details?.youtubeVideoId?.trim() ||
  details?.userYoutubeOverrideId?.trim() ||
  details?.discogsMatchedYoutubeId?.trim() ||
  null;

export const resolvePlaybackSkipYoutubeIdFromDetails = (
  details?: PlaybackSkipSentryDetails,
): string | null => resolvePlaybackSkipYoutubeId(details);

const resolvePlaybackSkipTrackDetailLine = (
  details: PlaybackSkipSentryDetails | undefined,
  trackLabel: string,
): string => {
  if (details?.trackPosition && details?.trackTitle) {
    return `${details.trackPosition} · ${details.trackTitle}`;
  }

  if (details?.previewVideoTitle?.trim()) {
    return details.previewVideoTitle.trim();
  }

  return trackLabel;
};

const resolvePlaybackSkipReleaseLine = (
  details?: PlaybackSkipSentryDetails,
): string =>
  [details?.artist, details?.releaseTitle]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" · ");

export const buildPlaybackSkipSentryMessage = ({
  source,
  reason,
  details,
}: {
  source: PlaybackSkipSource;
  reason: string;
  trackLabel: string;
  details?: PlaybackSkipSentryDetails;
}): string => {
  const headline = resolvePlaybackSkipHeadline(
    source,
    details?.connectionQuality,
  );

  const segments = [`${headline} - ${reason}`];
  const youtubeId = resolvePlaybackSkipYoutubeId(details);
  if (youtubeId) {
    segments.push(`yt:${youtubeId}`);
  }

  return segments.join(" - ");
};

export const buildPlaybackSkipSentryDetailLine = ({
  trackLabel,
  details,
}: {
  source: PlaybackSkipSource;
  reason: string;
  trackLabel: string;
  details?: PlaybackSkipSentryDetails;
}): string => {
  const segments = [resolvePlaybackSkipTrackDetailLine(details, trackLabel)];

  const releaseLine = resolvePlaybackSkipReleaseLine(details);
  if (releaseLine) {
    segments.push(releaseLine);
  }

  const youtubeId = resolvePlaybackSkipYoutubeId(details);
  if (youtubeId) {
    segments.push(`yt:${youtubeId}`);
  }

  return segments.join(" — ");
};

export const buildPlaybackSkipSentryTags = ({
  source,
  errorCode,
  details,
}: {
  source: PlaybackSkipSource;
  errorCode: number;
  details?: PlaybackSkipSentryDetails;
}): Record<string, string> => {
  const tags: Record<string, string> = {
    "playback.skip_source": source,
    "playback.youtube_error_code": String(errorCode),
  };

  if (details?.releaseId !== undefined) {
    tags["playback.release_id"] = String(details.releaseId);
  }
  if (details?.instanceId) {
    tags["playback.instance_id"] = details.instanceId;
  }
  if (details?.trackPosition) {
    tags["playback.track_position"] = details.trackPosition;
  }
  if (details?.trackKey) {
    tags["playback.track_key"] = details.trackKey;
  }
  if (details?.publicPlaylistId) {
    tags["playback.public_playlist_id"] = details.publicPlaylistId;
  }
  const youtubeId = resolvePlaybackSkipYoutubeId(details);
  if (youtubeId) {
    tags["playback.youtube_video_id"] = youtubeId;
  }
  if (details?.connectionQuality) {
    tags["playback.connection_quality"] = details.connectionQuality;
  }
  if (details?.watchdogMs !== undefined) {
    tags["playback.watchdog_ms"] = String(details.watchdogMs);
  }
  if (details?.embedProbeResult) {
    tags["playback.embed_probe"] = details.embedProbeResult;
  }
  if (details?.watchdogSkipKind) {
    tags["playback.watchdog_skip_kind"] = details.watchdogSkipKind;
  }
  if (details?.confirmGateMissingAtSkip) {
    tags["playback.confirm_gate_missing"] = "true";
  }
  if (details?.embedConfirmed !== undefined) {
    tags["playback.embed_confirmed"] = String(details.embedConfirmed);
  }
  if (details?.videoUiLoading !== undefined) {
    tags["playback.video_ui_loading"] = String(details.videoUiLoading);
  }
  if (details?.youtubeIdSource) {
    tags["playback.youtube_id_source"] = details.youtubeIdSource;
  }
  if (details?.documentHidden !== undefined) {
    tags["playback.document_hidden"] = String(details.documentHidden);
  }
  if (details?.firstPlayFromIdle !== undefined) {
    tags["playback.first_play_from_idle"] = String(details.firstPlayFromIdle);
  }
  if (details?.queueLengthBucket) {
    tags["playback.queue_length_bucket"] = details.queueLengthBucket;
  }
  if (details?.syncProbeAttemptedBeforeSkip !== undefined) {
    tags["playback.sync_probe_before_skip"] = String(
      details.syncProbeAttemptedBeforeSkip,
    );
  }
  if (details?.playbackSurface) {
    tags["playback.surface"] = details.playbackSurface;
  }
  if (details?.skipReportIndex !== undefined) {
    tags["playback.skip_report_index"] = String(details.skipReportIndex);
  }
  if (details?.skipReportSessionId) {
    tags["playback.skip_report_session_id"] = details.skipReportSessionId;
  }

  return tags;
};
