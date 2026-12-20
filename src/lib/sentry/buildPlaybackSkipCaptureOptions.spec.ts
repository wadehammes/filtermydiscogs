import { describe, expect, it } from "@jest/globals";
import { buildPlaybackSkipCaptureOptions } from "src/lib/sentry/buildPlaybackSkipCaptureOptions";
import { playbackSkipLogEntryFactory } from "src/tests/factories/PlaybackSkipLogEntry.factory";

describe("buildPlaybackSkipCaptureOptions", () => {
  it("when embed unavailable, uses playback-skip fingerprint and user.visible tag", () => {
    const options = buildPlaybackSkipCaptureOptions(
      playbackSkipLogEntryFactory.embedUnavailableFallback({
        trackLabel: "A1 False skip",
        context: { trackKey: "inst-a1", youtubeVideoId: "abc123" },
      }),
    );

    expect(options.fingerprint).toEqual([
      "playback-skip",
      "watchdog",
      "Private, removed, blocked, or still loading",
    ]);
    expect(options.tags["user.visible"]).toBe("true");
    expect(options.tags["playback.skip_source"]).toBe("watchdog");
    expect(options.extra.userReported).toBe(false);
  });

  it("when watchdog telemetry is present, surfaces triage tags", () => {
    const options = buildPlaybackSkipCaptureOptions(
      playbackSkipLogEntryFactory.embedUnavailableFallback({
        context: {
          embedProbeResult: "embeddable",
          watchdogSkipKind: "confirm_gate_missing",
          confirmGateMissingAtSkip: true,
          playbackSurface: "release_modal",
          embedConfirmed: false,
          videoUiLoading: true,
          firstPlayFromIdle: true,
          skipReportIndex: 1,
          skipReportSessionId: "abc12def",
        },
      }),
    );

    expect(options.tags["playback.embed_probe"]).toBe("embeddable");
    expect(options.tags["playback.watchdog_skip_kind"]).toBe(
      "confirm_gate_missing",
    );
    expect(options.tags["playback.surface"]).toBe("release_modal");
    expect(options.tags["playback.first_play_from_idle"]).toBe("true");
    expect(options.tags["playback.confirm_gate_missing"]).toBe("true");
    expect(options.tags["playback.embed_confirmed"]).toBe("false");
    expect(options.tags["playback.video_ui_loading"]).toBe("true");
    expect(options.tags["playback.skip_report_index"]).toBe("1");
    expect(options.tags["playback.skip_report_session_id"]).toBe("abc12def");
    expect(options.extra.userYoutubeOverrideId).toBeUndefined();
    expect(options.extra.discogsMatchedYoutubeId).toBeUndefined();
  });
});
