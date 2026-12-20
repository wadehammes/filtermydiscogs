import type { PlaybackSkipSentryDetails } from "src/lib/sentry/buildPlaybackSkipSentryEvent";
import type {
  InfoDeliveryCurrentTimeBucket,
  PlaybackQueueLengthBucket,
  PlaybackSkipSurface,
  PlaybackSkipYoutubeIdSource,
  PlaybackWatchdogSkipKind,
} from "src/lib/sentry/playbackSkipSentryDetails.types";
import { definedProps } from "src/utils/definedProps";
import type { PlaybackEmbedSessionState } from "src/utils/playbackEmbedSession";
import type { PlaybackEmbedConnectionQuality } from "src/utils/playbackEmbedStartWatchdog";

const resolveMsSince = (
  startedAtMs: number | null | undefined,
  nowMs: number,
): number | undefined => {
  if (startedAtMs == null) {
    return undefined;
  }

  return Math.max(0, nowMs - startedAtMs);
};

export const resolveInfoDeliveryCurrentTimeBucket = (
  currentTime: number | undefined,
): InfoDeliveryCurrentTimeBucket => {
  if (currentTime === undefined || !Number.isFinite(currentTime)) {
    return "none";
  }

  if (currentTime === 0) {
    return "zero";
  }

  return "positive";
};

export const resolvePlaybackQueueLengthBucket = (
  queueLength: number,
): PlaybackQueueLengthBucket => {
  if (queueLength <= 1) {
    return "1";
  }

  if (queueLength <= 5) {
    return "2-5";
  }

  return "6+";
};

export const resolvePlaybackYoutubeIdSource = ({
  resolvedYoutubeVideoId,
  watchdogVideoId,
  embedVideoId,
  discogsMatchedYoutubeId,
  userYoutubeOverrideId,
}: {
  resolvedYoutubeVideoId: string | null;
  watchdogVideoId: string | null;
  embedVideoId: string | null;
  discogsMatchedYoutubeId: string | null;
  userYoutubeOverrideId: string | null;
}): PlaybackSkipYoutubeIdSource | undefined => {
  const trimmedResolved = resolvedYoutubeVideoId?.trim() ?? null;

  if (!trimmedResolved) {
    return undefined;
  }

  if (watchdogVideoId?.trim() === trimmedResolved) {
    return "watchdog_ref";
  }

  if (embedVideoId?.trim() === trimmedResolved) {
    return "active_embed";
  }

  if (userYoutubeOverrideId?.trim() === trimmedResolved) {
    return "user_override";
  }

  if (discogsMatchedYoutubeId?.trim() === trimmedResolved) {
    return "discogs_matched";
  }

  return "unknown";
};

export const resolveEmbedConfirmGateMissingAtSkip = ({
  embedConfirmed,
  loadStartedAtMs,
  videoUiLoadingCycleStartedAtMs,
}: {
  embedConfirmed: boolean;
  loadStartedAtMs: number | null;
  videoUiLoadingCycleStartedAtMs: number | null;
}): boolean =>
  !embedConfirmed &&
  loadStartedAtMs != null &&
  videoUiLoadingCycleStartedAtMs == null;

const resolveYoutubeIdsMismatch = ({
  loadingTargetVideoId,
  watchdogVideoId,
  embedVideoId,
}: {
  loadingTargetVideoId: string | null;
  watchdogVideoId: string | null;
  embedVideoId: string | null;
}): boolean => {
  const ids = [loadingTargetVideoId, watchdogVideoId, embedVideoId]
    .map((id) => id?.trim() ?? "")
    .filter(Boolean);

  return new Set(ids).size > 1;
};

const resolveSlowNetworkConnectionQuality = (
  connectionQuality?: PlaybackEmbedConnectionQuality,
): boolean => connectionQuality === "slow" || connectionQuality === "moderate";

export const resolvePlaybackWatchdogSkipKind = ({
  documentHidden,
  connectionQuality,
  embedWatchdogLoadingRearmCount,
  embedConfirmed,
  loadStartedAtMs,
  videoUiLoadingCycleStartedAtMs,
  loadingTargetVideoId,
  watchdogVideoId,
  embedVideoId,
}: {
  documentHidden: boolean;
  connectionQuality?: PlaybackEmbedConnectionQuality;
  embedWatchdogLoadingRearmCount: number;
  embedConfirmed: boolean;
  loadStartedAtMs: number | null;
  videoUiLoadingCycleStartedAtMs: number | null;
  loadingTargetVideoId: string | null;
  watchdogVideoId: string | null;
  embedVideoId: string | null;
}): PlaybackWatchdogSkipKind => {
  if (documentHidden) {
    return "hidden_tab";
  }

  if (
    resolveEmbedConfirmGateMissingAtSkip({
      embedConfirmed,
      loadStartedAtMs,
      videoUiLoadingCycleStartedAtMs,
    })
  ) {
    return "confirm_gate_missing";
  }

  if (embedWatchdogLoadingRearmCount > 0) {
    return "loading_rearmed";
  }

  if (
    resolveYoutubeIdsMismatch({
      loadingTargetVideoId,
      watchdogVideoId,
      embedVideoId,
    })
  ) {
    return "id_mismatch";
  }

  if (resolveSlowNetworkConnectionQuality(connectionQuality)) {
    return "slow_network";
  }

  return "unknown";
};

export const resolvePlaybackSkipSurfaceForSentry = ({
  publicPlaylistId,
  previewVideoTitle,
  lastStartSurface,
}: {
  publicPlaylistId?: string | null | undefined;
  previewVideoTitle?: string | null | undefined;
  lastStartSurface: PlaybackSkipSurface;
}): PlaybackSkipSurface => {
  if (publicPlaylistId?.trim()) {
    return "public_playlist";
  }

  if (previewVideoTitle?.trim()) {
    return "release_preview";
  }

  return lastStartSurface;
};

export type PlaybackSkipWatchdogTelemetryInput = {
  nowMs: number;
  documentHidden: boolean;
  embedSession: PlaybackEmbedSessionState;
  pendingPlayFromGesture: boolean;
  embedWatchdogLoadingRearmCount: number;
  syncProbeAttemptedBeforeSkip: boolean;
  watchdogVideoId: string | null;
  embedVideoId: string | null;
  discogsMatchedYoutubeId: string | null;
  userYoutubeOverrideId: string | null;
  resolvedYoutubeVideoId: string | null;
  connectionQuality?: PlaybackEmbedConnectionQuality;
  watchdogMs?: number;
  playbackSurface: PlaybackSkipSurface;
  playbackHistoryLength: number;
  upcomingQueueLength: number;
  similarTailLoading: boolean;
  priorUnavailableSkipInSession: boolean;
  lastInfoDeliveryCurrentTime: number | undefined;
};

export const resolvePlaybackSkipWatchdogTelemetry = (
  input: PlaybackSkipWatchdogTelemetryInput,
): PlaybackSkipSentryDetails => {
  const { embedSession, nowMs } = input;
  const withinTrackSwitchGrace =
    embedSession.trackSwitchGraceUntilMs != null &&
    nowMs < embedSession.trackSwitchGraceUntilMs;

  const msSinceVideoUiLoadingCycleStarted = resolveMsSince(
    embedSession.videoUiLoadingCycleStartedAtMs,
    nowMs,
  );
  const msSinceImperativeLoadStarted = resolveMsSince(
    embedSession.imperativeLoadStartedAtMs,
    nowMs,
  );
  const msSinceLoadStarted = resolveMsSince(
    embedSession.loadStartedAtMs,
    nowMs,
  );

  const confirmGateMissingAtSkip = resolveEmbedConfirmGateMissingAtSkip({
    embedConfirmed: embedSession.embedConfirmed,
    loadStartedAtMs: embedSession.loadStartedAtMs,
    videoUiLoadingCycleStartedAtMs: embedSession.videoUiLoadingCycleStartedAtMs,
  });

  const watchdogSkipKind = resolvePlaybackWatchdogSkipKind({
    documentHidden: input.documentHidden,
    embedWatchdogLoadingRearmCount: input.embedWatchdogLoadingRearmCount,
    embedConfirmed: embedSession.embedConfirmed,
    loadStartedAtMs: embedSession.loadStartedAtMs,
    videoUiLoadingCycleStartedAtMs: embedSession.videoUiLoadingCycleStartedAtMs,
    loadingTargetVideoId: embedSession.loadingTargetVideoId,
    watchdogVideoId: input.watchdogVideoId,
    embedVideoId: input.embedVideoId,
    ...definedProps({
      connectionQuality: input.connectionQuality,
    }),
  });

  const youtubeIdSource = resolvePlaybackYoutubeIdSource({
    resolvedYoutubeVideoId: input.resolvedYoutubeVideoId,
    watchdogVideoId: input.watchdogVideoId,
    embedVideoId: input.embedVideoId,
    discogsMatchedYoutubeId: input.discogsMatchedYoutubeId,
    userYoutubeOverrideId: input.userYoutubeOverrideId,
  });

  const firstPlayFromIdle =
    input.playbackHistoryLength === 0 && !input.priorUnavailableSkipInSession;

  return definedProps({
    embedConfirmed: embedSession.embedConfirmed,
    videoUiLoading: embedSession.videoUiLoading,
    documentHidden: input.documentHidden,
    pendingPlayFromGesture: input.pendingPlayFromGesture,
    loadGeneration: embedSession.loadGeneration,
    msSinceVideoUiLoadingCycleStarted,
    msSinceImperativeLoadStarted,
    msSinceLoadStarted,
    loadingTargetVideoId: embedSession.loadingTargetVideoId,
    embedWatchdogLoadingRearmCount: input.embedWatchdogLoadingRearmCount,
    withinTrackSwitchGrace,
    infoDeliveryCurrentTimeBucket: resolveInfoDeliveryCurrentTimeBucket(
      input.lastInfoDeliveryCurrentTime,
    ),
    syncProbeAttemptedBeforeSkip: input.syncProbeAttemptedBeforeSkip,
    playbackSurface: input.playbackSurface,
    firstPlayFromIdle,
    queueLengthBucket: resolvePlaybackQueueLengthBucket(
      input.upcomingQueueLength + 1,
    ),
    similarTailLoading: input.similarTailLoading,
    priorUnavailableSkipInSession: input.priorUnavailableSkipInSession,
    confirmGateMissingAtSkip,
    watchdogSkipKind,
    youtubeIdSource,
    watchdogMs: input.watchdogMs,
    connectionQuality: input.connectionQuality,
  });
};
