import {
  buildPlaybackSkipCaptureOptions,
  type PlaybackSkipCapturePayload,
} from "src/lib/sentry/buildPlaybackSkipCaptureOptions";
import { captureAppMessage } from "src/lib/sentry/captureAppMessage.client";
import { capturePlaybackSkipUserFeedback } from "src/lib/sentry/capturePlaybackSkipUserFeedback.client";
import { capturePlaybackSkipUserReportIssue } from "src/lib/sentry/capturePlaybackSkipUserReportIssue.client";
import {
  deliverPlaybackSkipAutoReportWithReplay,
  shouldDeliverPlaybackSkipAutoReportWithReplay,
} from "src/lib/sentry/deliverPlaybackSkipAutoReportWithReplay.client";
import { deliverSentryClientCapture } from "src/lib/sentry/deliverSentryClientCapture.client";
import { resolvePlaybackSkipAutoReportDecision } from "src/lib/sentry/playbackSkipSentryAutoReport.client";
import { createPlaybackSkipSentrySessionId } from "src/lib/sentry/playbackSkipSentrySessionId.client";
import type { PlaybackSkipUserReportFormValues } from "src/lib/validation/playbackSkipUserReport.schemas";
import { definedProps } from "src/utils/definedProps";

const MAX_PLAYBACK_SKIP_SENTRY_REPORTS = 15;
let playbackSkipSentryReportCount = 0;

const PLAYBACK_SKIP_SENTRY_SESSION_ID = createPlaybackSkipSentrySessionId();

export const resetPlaybackSkipSentryReportCountForTests = () => {
  playbackSkipSentryReportCount = 0;
};

export const setPlaybackSkipSentryReportCountForTests = (count: number) => {
  playbackSkipSentryReportCount = count;
};

export const getPlaybackSkipSentryReportCountForTests = () =>
  playbackSkipSentryReportCount;

const capturePlaybackSkipReport = async (
  payload: PlaybackSkipCapturePayload,
) => {
  if (shouldDeliverPlaybackSkipAutoReportWithReplay(payload)) {
    await deliverPlaybackSkipAutoReportWithReplay(payload);
    return;
  }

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
  await capturePlaybackSkipReport(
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
