import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  resolvePlaybackSkipYoutubeVideoId,
  shouldAutoReportPlaybackSkipToSentry,
} from "src/lib/sentry/playbackSkipSentryAutoReport.client";
import { playbackSkipLogEntryFactory } from "src/tests/factories/PlaybackSkipLogEntry.factory";
import { dispatchYoutubeEmbedIframeMessage } from "src/tests/utils/dispatchYoutubeEmbedIframeMessage";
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

  it("when watchdog skip probe reports not_embeddable, returns false", async () => {
    const decisionPromise = shouldAutoReportPlaybackSkipToSentry(
      playbackSkipLogEntryFactory.watchdogFallbackReport({
        context: { youtubeVideoId: "7vKGCrd9RFk" },
      }),
    );

    await Promise.resolve();

    const iframe = document.querySelector("iframe");

    dispatchYoutubeEmbedIframeMessage(iframe as HTMLIFrameElement, {
      event: "onError",
      info: 150,
    });

    await expect(decisionPromise).resolves.toBe(false);
  });
});
