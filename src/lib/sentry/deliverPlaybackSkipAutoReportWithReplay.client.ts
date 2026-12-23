"use client";

import type { PlaybackSkipCapturePayload } from "src/lib/sentry/buildPlaybackSkipCaptureOptions";
import { buildPlaybackSkipCaptureOptions } from "src/lib/sentry/buildPlaybackSkipCaptureOptions";
import { captureAppMessage } from "src/lib/sentry/captureAppMessage.client";
import { flushSentryClient } from "src/lib/sentry/flushSentryClient.client";
import { resolvePlaybackSkipSource } from "src/lib/sentry/playbackSkipSentrySource";
import { resolveSentryReplayIntegration } from "src/lib/sentry/sentryReplayIntegration.client";

const flushPlaybackSkipReplayIfEnabled = async (): Promise<
  string | undefined
> => {
  const replay = resolveSentryReplayIntegration();
  if (!replay) {
    return undefined;
  }

  await replay.flush().catch(() => undefined);

  return replay.getReplayId();
};

export const deliverPlaybackSkipAutoReportWithReplay = async (
  payload: PlaybackSkipCapturePayload,
): Promise<boolean> => {
  const options = buildPlaybackSkipCaptureOptions(payload);
  const replayId = await flushPlaybackSkipReplayIfEnabled();

  captureAppMessage(options.message, {
    level: options.level,
    fingerprint: options.fingerprint,
    tags: {
      ...options.tags,
      ...(replayId ? { replayId } : {}),
    },
    extra: options.extra,
  });

  return flushSentryClient();
};

export const shouldDeliverPlaybackSkipAutoReportWithReplay = (
  payload: PlaybackSkipCapturePayload,
): boolean => resolvePlaybackSkipSource(payload.errorCode) === "watchdog";
