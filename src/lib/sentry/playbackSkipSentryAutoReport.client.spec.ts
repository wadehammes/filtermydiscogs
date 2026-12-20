import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  resolvePlaybackSkipAutoReportDecision,
  resolvePlaybackSkipYoutubeVideoId,
  shouldAutoReportPlaybackSkipToSentry,
} from "src/lib/sentry/playbackSkipSentryAutoReport.client";
import { dispatchYoutubeEmbedIframeMessage } from "src/tests/utils/dispatchYoutubeEmbedIframeMessage";
import { PLAYBACK_EMBED_UNAVAILABLE_FALLBACK } from "src/utils/playbackEmbedUnavailableSkip";
import { YOUTUBE_EMBED_ERROR_EMBED_DISABLED_ALT } from "src/utils/playbackSkippedTrackLog";

describe("shouldAutoReportPlaybackSkipToSentry", () => {
  beforeEach(() => {
    jest.useRealTimers();
  });

  afterEach(() => {
    for (const iframe of document.querySelectorAll("iframe")) {
      iframe.remove();
    }

    jest.useRealTimers();
  });

  it("reads youtubeVideoId from skip context", () => {
    expect(
      resolvePlaybackSkipYoutubeVideoId({
        errorCode: YOUTUBE_EMBED_ERROR_EMBED_DISABLED_ALT,
        trackLabel: "A1",
        reason: "Cannot play in embedded player",
        context: { youtubeVideoId: "7vKGCrd9RFk" },
      }),
    ).toBe("7vKGCrd9RFk");
  });

  it("when skip has no youtube id, auto-reports without embed probe", async () => {
    await expect(
      resolvePlaybackSkipAutoReportDecision({
        errorCode: YOUTUBE_EMBED_ERROR_EMBED_DISABLED_ALT,
        trackLabel: "A1",
        reason: "Cannot play in embedded player",
        context: {},
      }),
    ).resolves.toEqual({
      shouldReport: true,
      embedProbeResult: "skipped_no_video_id",
    });
  });

  it("shouldAutoReportPlaybackSkipToSentry mirrors resolvePlaybackSkipAutoReportDecision", async () => {
    await expect(
      shouldAutoReportPlaybackSkipToSentry({
        errorCode: PLAYBACK_EMBED_UNAVAILABLE_FALLBACK,
        trackLabel: "A1",
        reason: "Private, removed, blocked, or still loading",
        context: { documentHidden: true },
      }),
    ).resolves.toBe(false);
  });

  it("when embed watchdog skip fired in a hidden tab, does not auto-report", async () => {
    await expect(
      resolvePlaybackSkipAutoReportDecision({
        errorCode: PLAYBACK_EMBED_UNAVAILABLE_FALLBACK,
        trackLabel: "A1",
        reason: "Private, removed, blocked, or still loading",
        context: {
          documentHidden: true,
          youtubeVideoId: "7vKGCrd9RFk",
        },
      }),
    ).resolves.toEqual({ shouldReport: false, embedProbeResult: "unknown" });
  });

  it("when probe reports not_embeddable, returns false", async () => {
    const decisionPromise = shouldAutoReportPlaybackSkipToSentry({
      errorCode: YOUTUBE_EMBED_ERROR_EMBED_DISABLED_ALT,
      trackLabel: "A1",
      reason: "Cannot play in embedded player",
      context: { youtubeVideoId: "7vKGCrd9RFk" },
    });

    await Promise.resolve();

    const iframe = document.querySelector("iframe");

    dispatchYoutubeEmbedIframeMessage(iframe as HTMLIFrameElement, {
      event: "onError",
      info: 150,
    });

    await expect(decisionPromise).resolves.toBe(false);
  });
});
