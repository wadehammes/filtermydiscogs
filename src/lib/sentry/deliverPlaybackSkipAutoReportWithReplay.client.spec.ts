import { describe, expect, it } from "@jest/globals";
import { PLAYBACK_EMBED_UNAVAILABLE_FALLBACK } from "src/constants/playbackEmbedErrorCodes";
import { shouldDeliverPlaybackSkipAutoReportWithReplay } from "src/lib/sentry/deliverPlaybackSkipAutoReportWithReplay.client";
import { playbackSkipLogEntryFactory } from "src/tests/factories/PlaybackSkipLogEntry.factory";

describe("shouldDeliverPlaybackSkipAutoReportWithReplay", () => {
  it("when youtube skip payload gate, returns false for non-watchdog sources", () => {
    expect(
      shouldDeliverPlaybackSkipAutoReportWithReplay(
        playbackSkipLogEntryFactory.build({
          errorCode: PLAYBACK_EMBED_UNAVAILABLE_FALLBACK + 1,
        }),
      ),
    ).toBe(false);
    expect(
      shouldDeliverPlaybackSkipAutoReportWithReplay(
        playbackSkipLogEntryFactory.watchdogFallbackReport(),
      ),
    ).toBe(true);
  });
});
