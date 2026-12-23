import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { captureAppMessage } from "src/lib/sentry/captureAppMessage.client";
import type { deliverPlaybackSkipAutoReportWithReplay } from "src/lib/sentry/deliverPlaybackSkipAutoReportWithReplay.client";
import type { deliverSentryClientCapture } from "src/lib/sentry/deliverSentryClientCapture.client";
import type { resolvePlaybackSkipAutoReportDecision } from "src/lib/sentry/playbackSkipSentryAutoReport.client";
import { getMockedExport } from "src/tests/mocks/getMockedExport";
import { YOUTUBE_EMBED_ERROR_VIDEO_UNAVAILABLE } from "src/utils/playbackSkippedTrackLog";

jest.mock("src/lib/sentry/captureAppMessage.client", () => ({
  captureAppMessage: jest.fn(),
}));

jest.mock(
  "src/lib/sentry/deliverPlaybackSkipAutoReportWithReplay.client",
  () => {
    const actual = jest.requireActual<
      typeof import("src/lib/sentry/deliverPlaybackSkipAutoReportWithReplay.client")
    >("src/lib/sentry/deliverPlaybackSkipAutoReportWithReplay.client");

    return {
      ...actual,
      deliverPlaybackSkipAutoReportWithReplay: jest.fn(async () => true),
    };
  },
);

jest.mock("src/lib/sentry/playbackSkipSentryAutoReport.client", () => ({
  resolvePlaybackSkipAutoReportDecision: jest.fn(async () => ({
    shouldReport: true,
    embedProbeResult: "embeddable",
  })),
  shouldAutoReportPlaybackSkipToSentry: jest.fn(async () => true),
}));

jest.mock("src/lib/sentry/deliverSentryClientCapture.client", () => ({
  deliverSentryClientCapture: jest.fn(async (capture: () => void) => {
    capture();
    return true;
  }),
}));

const mockResolvePlaybackSkipAutoReportDecision = getMockedExport<
  typeof resolvePlaybackSkipAutoReportDecision
>(
  "src/lib/sentry/playbackSkipSentryAutoReport.client",
  "resolvePlaybackSkipAutoReportDecision",
);

const mockDeliverSentryClientCapture = getMockedExport<
  typeof deliverSentryClientCapture
>(
  "src/lib/sentry/deliverSentryClientCapture.client",
  "deliverSentryClientCapture",
);

const mockCaptureAppMessage = getMockedExport<typeof captureAppMessage>(
  "src/lib/sentry/captureAppMessage.client",
  "captureAppMessage",
);

const mockDeliverPlaybackSkipAutoReportWithReplay = getMockedExport<
  typeof deliverPlaybackSkipAutoReportWithReplay
>(
  "src/lib/sentry/deliverPlaybackSkipAutoReportWithReplay.client",
  "deliverPlaybackSkipAutoReportWithReplay",
);

describe("reportPlaybackSkipToSentry", () => {
  let reportPlaybackSkipToSentry: typeof import("src/lib/sentry/reportPlaybackSkip").reportPlaybackSkipToSentry;
  let reportUserPlaybackSkipToSentry: typeof import("src/lib/sentry/reportPlaybackSkip").reportUserPlaybackSkipToSentry;
  let getPlaybackSkipSentryReportCountForTests: typeof import("src/lib/sentry/reportPlaybackSkip").getPlaybackSkipSentryReportCountForTests;
  let resetPlaybackSkipSentryReportCountForTests: typeof import("src/lib/sentry/reportPlaybackSkip").resetPlaybackSkipSentryReportCountForTests;
  let setPlaybackSkipSentryReportCountForTests: typeof import("src/lib/sentry/reportPlaybackSkip").setPlaybackSkipSentryReportCountForTests;
  let playbackSkipLogEntryFactory: typeof import("src/tests/factories/PlaybackSkipLogEntry.factory").playbackSkipLogEntryFactory;

  beforeAll(async () => {
    ({
      reportPlaybackSkipToSentry,
      reportUserPlaybackSkipToSentry,
      getPlaybackSkipSentryReportCountForTests,
      resetPlaybackSkipSentryReportCountForTests,
      setPlaybackSkipSentryReportCountForTests,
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
    mockDeliverPlaybackSkipAutoReportWithReplay.mockClear();
    mockDeliverPlaybackSkipAutoReportWithReplay.mockResolvedValue(true);
    mockCaptureAppMessage.mockClear();
    mockResolvePlaybackSkipAutoReportDecision.mockClear();
    mockResolvePlaybackSkipAutoReportDecision.mockResolvedValue({
      shouldReport: true,
      embedProbeResult: "embeddable",
    });
    resetPlaybackSkipSentryReportCountForTests();
  });

  it("when session cap is reached after embed probe resolves, does not capture", async () => {
    const payload = playbackSkipLogEntryFactory.build({
      trackLabel: "Race",
      reason: "Unavailable",
      errorCode: YOUTUBE_EMBED_ERROR_VIDEO_UNAVAILABLE,
    });
    let releasePending: (() => void) | undefined;
    const probeGate = new Promise<void>((resolve) => {
      releasePending = resolve;
    });

    mockResolvePlaybackSkipAutoReportDecision.mockImplementation(async () => {
      await probeGate;
      return { shouldReport: true, embedProbeResult: "embeddable" };
    });

    setPlaybackSkipSentryReportCountForTests(14);

    const firstReport = reportPlaybackSkipToSentry(payload);
    const secondReport = reportPlaybackSkipToSentry(payload);
    releasePending?.();
    await Promise.all([firstReport, secondReport]);

    expect(getPlaybackSkipSentryReportCountForTests()).toBe(15);
    expect(mockCaptureAppMessage).toHaveBeenCalledTimes(1);
  });

  it("when embed watchdog unavailable skip and auto-report allows, sends to Sentry", async () => {
    await reportPlaybackSkipToSentry(
      playbackSkipLogEntryFactory.watchdogFallbackReport(),
    );

    expect(getPlaybackSkipSentryReportCountForTests()).toBe(1);
    expect(mockResolvePlaybackSkipAutoReportDecision).toHaveBeenCalledTimes(1);
    expect(mockDeliverPlaybackSkipAutoReportWithReplay).toHaveBeenCalledTimes(
      1,
    );
    expect(mockCaptureAppMessage).not.toHaveBeenCalled();
  });

  it("when YouTube onError skip auto-reports, uses captureAppMessage without replay delivery", async () => {
    await reportPlaybackSkipToSentry(
      playbackSkipLogEntryFactory.build({
        errorCode: YOUTUBE_EMBED_ERROR_VIDEO_UNAVAILABLE,
      }),
    );

    expect(mockDeliverPlaybackSkipAutoReportWithReplay).not.toHaveBeenCalled();
    expect(mockCaptureAppMessage).toHaveBeenCalledTimes(1);
  });

  it("when embed probe reports not_embeddable, does not send to Sentry", async () => {
    mockResolvePlaybackSkipAutoReportDecision.mockResolvedValue({
      shouldReport: false,
      embedProbeResult: "not_embeddable",
    });

    await reportPlaybackSkipToSentry(
      playbackSkipLogEntryFactory.watchdogFallbackReport({
        context: { youtubeVideoId: "dQw4w9WgXcQ" },
      }),
    );

    expect(mockResolvePlaybackSkipAutoReportDecision).toHaveBeenCalledTimes(1);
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
