import { describe, expect, it } from "@jest/globals";
import {
  buildPlaybackSkipSentryDetailLine,
  buildPlaybackSkipSentryMessage,
  buildPlaybackSkipSentryTags,
  resolvePlaybackSkipYoutubeIdFromDetails,
} from "src/lib/sentry/buildPlaybackSkipSentryEvent";

describe("buildPlaybackSkipSentryEvent", () => {
  it("builds a short Sentry message and a full detail line", () => {
    const shared = {
      source: "youtube" as const,
      reason: "Cannot play in embedded player",
      trackLabel: "A1 Magma - Zorg (12), Eclipse",
      details: {
        trackPosition: "A1",
        trackTitle: "Magma",
        artist: "Zorg (12)",
        releaseTitle: "Eclipse",
        youtubeVideoId: "D28Y_SmFtbQ",
      },
    };

    expect(buildPlaybackSkipSentryMessage(shared)).toBe(
      "YouTube Embed Error - Cannot play in embedded player - yt:D28Y_SmFtbQ",
    );

    expect(buildPlaybackSkipSentryDetailLine(shared)).toBe(
      "A1 · Magma — Zorg (12) · Eclipse — yt:D28Y_SmFtbQ",
    );

    expect(
      buildPlaybackSkipSentryMessage({
        source: "watchdog",
        reason: "Private, removed, blocked, or still loading",
        trackLabel: "fallback label",
        details: {
          connectionQuality: "slow",
          trackPosition: "A1",
          trackTitle: "Intro",
          artist: "Artist",
          releaseTitle: "Album",
          youtubeVideoId: "dQw4w9WgXcQ",
        },
      }),
    ).toBe(
      "Embed Load Watchdog (Slow Network) - Private, removed, blocked, or still loading - yt:dQw4w9WgXcQ",
    );

    expect(
      buildPlaybackSkipSentryDetailLine({
        source: "watchdog",
        reason: "Private, removed, blocked, or still loading",
        trackLabel: "fallback label",
        details: {
          connectionQuality: "slow",
          trackPosition: "A1",
          trackTitle: "Intro",
          artist: "Artist",
          releaseTitle: "Album",
          youtubeVideoId: "dQw4w9WgXcQ",
        },
      }),
    ).toBe("A1 · Intro — Artist · Album — yt:dQw4w9WgXcQ");
  });

  it("buildPlaybackSkipSentryTags maps watchdog telemetry fields", () => {
    const tags = buildPlaybackSkipSentryTags({
      source: "watchdog",
      errorCode: -1,
      details: {
        releaseId: 42,
        instanceId: "inst-1",
        trackPosition: "B2",
        trackKey: "inst-1:B2",
        publicPlaylistId: "pl-demo",
        youtubeVideoId: "yt123456789",
        userYoutubeOverrideId: "override-id",
        discogsMatchedYoutubeId: "discogs-id",
        connectionQuality: "slow",
        watchdogMs: 9000,
        embedProbeResult: "embeddable",
        watchdogSkipKind: "id_mismatch",
        confirmGateMissingAtSkip: true,
        embedConfirmed: false,
        videoUiLoading: true,
        youtubeIdSource: "watchdog_ref",
        documentHidden: false,
        firstPlayFromIdle: true,
        queueLengthBucket: "6+",
        syncProbeAttemptedBeforeSkip: true,
        playbackSurface: "dock",
        skipReportIndex: 3,
        skipReportSessionId: "sess-abc",
      },
    });

    expect(tags["playback.release_id"]).toBe("42");
    expect(tags["playback.youtube_video_id"]).toBe("yt123456789");
    expect(tags["playback.watchdog_skip_kind"]).toBe("id_mismatch");
    expect(tags["playback.confirm_gate_missing"]).toBe("true");
    expect(tags["playback.skip_report_session_id"]).toBe("sess-abc");
  });

  it("resolvePlaybackSkipYoutubeIdFromDetails falls back to override and discogs ids", () => {
    expect(
      resolvePlaybackSkipYoutubeIdFromDetails({
        userYoutubeOverrideId: "override-only",
      }),
    ).toBe("override-only");
    expect(
      resolvePlaybackSkipYoutubeIdFromDetails({
        discogsMatchedYoutubeId: "discogs-only",
      }),
    ).toBe("discogs-only");
  });

  it("buildPlaybackSkipSentryDetailLine uses preview title and public report headline", () => {
    expect(
      buildPlaybackSkipSentryMessage({
        source: "public_report",
        reason: "Wrong video",
        trackLabel: "fallback",
        details: { youtubeVideoId: "abc12345678" },
      }),
    ).toBe("Public playback video report - Wrong video - yt:abc12345678");

    expect(
      buildPlaybackSkipSentryDetailLine({
        source: "watchdog",
        reason: "skip",
        trackLabel: "fallback label",
        details: { previewVideoTitle: "  Official video  " },
      }),
    ).toBe("Official video");
  });
});
