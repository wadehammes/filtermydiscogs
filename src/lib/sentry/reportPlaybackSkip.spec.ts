import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { deliverSentryClientCapture } from "src/lib/sentry/deliverSentryClientCapture.client";
import type { shouldAutoReportPlaybackSkipToSentry } from "src/lib/sentry/playbackSkipSentryAutoReport.client";
import { getMockedExport } from "src/tests/mocks/getMockedExport";
import { YOUTUBE_EMBED_ERROR_VIDEO_UNAVAILABLE } from "src/utils/playbackSkippedTrackLog";

jest.mock("src/lib/sentry/captureAppMessage.client", () => ({
  captureAppMessage: jest.fn(),
}));

jest.mock("src/lib/sentry/playbackSkipSentryAutoReport.client", () => ({
  shouldAutoReportPlaybackSkipToSentry: jest.fn(async () => true),
}));

jest.mock("src/lib/sentry/deliverSentryClientCapture.client", () => ({
  deliverSentryClientCapture: jest.fn(async (capture: () => void) => {
    capture();
    return true;
  }),
}));

const mockShouldAutoReportPlaybackSkipToSentry = getMockedExport<
  typeof shouldAutoReportPlaybackSkipToSentry
>(
  "src/lib/sentry/playbackSkipSentryAutoReport.client",
  "shouldAutoReportPlaybackSkipToSentry",
);

const mockDeliverSentryClientCapture = getMockedExport<
  typeof deliverSentryClientCapture
>(
  "src/lib/sentry/deliverSentryClientCapture.client",
  "deliverSentryClientCapture",
);

describe("reportPlaybackSkipToSentry", () => {
  let reportPlaybackSkipToSentry: typeof import("src/lib/sentry/reportPlaybackSkip").reportPlaybackSkipToSentry;
  let reportUserPlaybackSkipToSentry: typeof import("src/lib/sentry/reportPlaybackSkip").reportUserPlaybackSkipToSentry;
  let getPlaybackSkipSentryReportCountForTests: typeof import("src/lib/sentry/reportPlaybackSkip").getPlaybackSkipSentryReportCountForTests;
  let resetPlaybackSkipSentryReportCountForTests: typeof import("src/lib/sentry/reportPlaybackSkip").resetPlaybackSkipSentryReportCountForTests;
  let playbackSkipLogEntryFactory: typeof import("src/tests/factories/PlaybackSkipLogEntry.factory").playbackSkipLogEntryFactory;

  beforeAll(async () => {
    ({
      reportPlaybackSkipToSentry,
      reportUserPlaybackSkipToSentry,
      getPlaybackSkipSentryReportCountForTests,
      resetPlaybackSkipSentryReportCountForTests,
    } = await import("src/lib/sentry/reportPlaybackSkip"));

    ({ playbackSkipLogEntryFactory } = await import(
      "src/tests/factories/PlaybackSkipLogEntry.factory"
    ));
  });

  beforeEach(() => {
    mockDeliverSentryClientCapture.mockClear();
    mockDeliverSentryClientCapture.mockImplementation(async (capture) => {
      capture();
      return true;
    });
    mockShouldAutoReportPlaybackSkipToSentry.mockClear();
    mockShouldAutoReportPlaybackSkipToSentry.mockResolvedValue(true);
    resetPlaybackSkipSentryReportCountForTests();
  });

  it("when embed watchdog unavailable skip and auto-report allows, sends to Sentry", async () => {
    await reportPlaybackSkipToSentry(
      playbackSkipLogEntryFactory.watchdogFallbackReport(),
    );

    expect(getPlaybackSkipSentryReportCountForTests()).toBe(1);
    expect(mockShouldAutoReportPlaybackSkipToSentry).toHaveBeenCalledTimes(1);
  });

  it("when embed probe reports not_embeddable, does not send to Sentry", async () => {
    mockShouldAutoReportPlaybackSkipToSentry.mockResolvedValue(false);

    await reportPlaybackSkipToSentry(
      playbackSkipLogEntryFactory.watchdogFallbackReport({
        context: { youtubeVideoId: "dQw4w9WgXcQ" },
      }),
    );

    expect(mockShouldAutoReportPlaybackSkipToSentry).toHaveBeenCalledTimes(1);
    expect(getPlaybackSkipSentryReportCountForTests()).toBe(0);
  });

  it("caps Sentry playback skip reports per session", async () => {
    const payloads = Array.from({ length: 20 }, (_, index) =>
      playbackSkipLogEntryFactory.build({
        trackLabel: `Track ${index}`,
        reason: "Unavailable",
        context: undefined,
        errorCode: YOUTUBE_EMBED_ERROR_VIDEO_UNAVAILABLE,
      }),
    );

    for (const payload of payloads) {
      await reportPlaybackSkipToSentry(payload);
    }

    expect(getPlaybackSkipSentryReportCountForTests()).toBe(15);
  });

  it("when user report, bypasses the session cap counter", async () => {
    const payloads = Array.from({ length: 20 }, (_, index) =>
      playbackSkipLogEntryFactory.build({
        trackLabel: `Track ${index}`,
        reason: "Unavailable",
        context: undefined,
        errorCode: YOUTUBE_EMBED_ERROR_VIDEO_UNAVAILABLE,
      }),
    );

    for (const payload of payloads) {
      await reportPlaybackSkipToSentry(payload);
    }

    void reportUserPlaybackSkipToSentry(
      playbackSkipLogEntryFactory.embedDisabledReport({
        trackLabel: "A1 False skip",
        context: { trackKey: "inst-a1", youtubeVideoId: "abc123" },
      }),
      { category: "wrong_video" },
    );

    expect(getPlaybackSkipSentryReportCountForTests()).toBe(15);
  });
});
