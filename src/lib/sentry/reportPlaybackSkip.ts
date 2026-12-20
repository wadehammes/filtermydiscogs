import {
  buildPlaybackSkipCaptureOptions,
  type PlaybackSkipCapturePayload,
} from "src/lib/sentry/buildPlaybackSkipCaptureOptions";
import { captureAppMessage } from "src/lib/sentry/captureAppMessage.client";
import { capturePlaybackSkipUserFeedback } from "src/lib/sentry/capturePlaybackSkipUserFeedback.client";
import { capturePlaybackSkipUserReportIssue } from "src/lib/sentry/capturePlaybackSkipUserReportIssue.client";
import { deliverSentryClientCapture } from "src/lib/sentry/deliverSentryClientCapture.client";
import { resolvePlaybackSkipAutoReportDecision } from "src/lib/sentry/playbackSkipSentryAutoReport.client";
import type { PlaybackSkipUserReportFormValues } from "src/lib/validation/playbackSkipUserReport.schemas";
import { definedProps } from "src/utils/definedProps";

const MAX_PLAYBACK_SKIP_SENTRY_REPORTS = 15;
let playbackSkipSentryReportCount = 0;
let playbackSkipSentrySessionIdFallbackCounter = 0;

const createPlaybackSkipSentrySessionId = (): string => {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID().slice(0, 8);
  }

  playbackSkipSentrySessionIdFallbackCounter += 1;
  return `${Date.now().toString(36)}-${playbackSkipSentrySessionIdFallbackCounter.toString(36)}`;
};

const PLAYBACK_SKIP_SENTRY_SESSION_ID = createPlaybackSkipSentrySessionId();

export const resetPlaybackSkipSentryReportCountForTests = () => {
  playbackSkipSentryReportCount = 0;
};

export const getPlaybackSkipSentryReportCountForTests = () =>
  playbackSkipSentryReportCount;

const capturePlaybackSkipReport = (payload: PlaybackSkipCapturePayload) => {
  const options = buildPlaybackSkipCaptureOptions(payload);
  captureAppMessage(options.message, {
    level: options.level,
    fingerprint: options.fingerprint,
    tags: options.tags,
    extra: options.extra,
  });
};

export const reportPlaybackSkipToSentry = async (
  payload: PlaybackSkipCapturePayload,
) => {
  if (playbackSkipSentryReportCount >= MAX_PLAYBACK_SKIP_SENTRY_REPORTS) {
    return;
  }

  const decision = await resolvePlaybackSkipAutoReportDecision(payload);

  if (!decision.shouldReport) {
    return;
  }

  if (playbackSkipSentryReportCount >= MAX_PLAYBACK_SKIP_SENTRY_REPORTS) {
    return;
  }

  playbackSkipSentryReportCount += 1;
  capturePlaybackSkipReport(
    definedProps({
      ...payload,
      context: definedProps({
        ...payload.context,
        embedProbeResult: decision.embedProbeResult,
        skipReportIndex: playbackSkipSentryReportCount,
        skipReportSessionId: PLAYBACK_SKIP_SENTRY_SESSION_ID,
      }),
    }),
  );
};

export const reportUserPlaybackSkipToSentry = (
  payload: PlaybackSkipCapturePayload,
  userReport: PlaybackSkipUserReportFormValues,
): Promise<boolean> =>
  deliverSentryClientCapture(() => {
    capturePlaybackSkipUserFeedback(payload, userReport);
    capturePlaybackSkipUserReportIssue(payload, userReport);
  });
