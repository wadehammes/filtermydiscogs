import { describe, expect, it } from "@jest/globals";
import { initialPlaybackEmbedSessionState } from "src/utils/playbackEmbedSession";
import {
  resolveEmbedConfirmGateMissingAtSkip,
  resolveInfoDeliveryCurrentTimeBucket,
  resolvePlaybackQueueLengthBucket,
  resolvePlaybackSkipSurfaceForSentry,
  resolvePlaybackSkipWatchdogTelemetry,
  resolvePlaybackWatchdogSkipKind,
  resolvePlaybackYoutubeIdSource,
} from "src/utils/playbackSkipWatchdogSentryTelemetry";

describe("playbackSkipWatchdogSentryTelemetry", () => {
  it("classifies confirm gate missing when load started without a video UI loading cycle", () => {
    expect(
      resolvePlaybackWatchdogSkipKind({
        documentHidden: false,
        embedWatchdogLoadingRearmCount: 0,
        embedConfirmed: false,
        loadStartedAtMs: 1000,
        videoUiLoadingCycleStartedAtMs: null,
        loadingTargetVideoId: "aaa",
        watchdogVideoId: "aaa",
        embedVideoId: "aaa",
      }),
    ).toBe("confirm_gate_missing");
  });

  it("classifies hidden tab before confirm gate heuristics", () => {
    expect(
      resolvePlaybackWatchdogSkipKind({
        documentHidden: true,
        embedWatchdogLoadingRearmCount: 2,
        embedConfirmed: false,
        loadStartedAtMs: 1000,
        videoUiLoadingCycleStartedAtMs: null,
        loadingTargetVideoId: "aaa",
        watchdogVideoId: "bbb",
        embedVideoId: "ccc",
      }),
    ).toBe("hidden_tab");
  });

  it("resolves youtube id source from matching refs", () => {
    expect(
      resolvePlaybackYoutubeIdSource({
        resolvedYoutubeVideoId: "watchdog-id",
        watchdogVideoId: "watchdog-id",
        embedVideoId: "embed-id",
        discogsMatchedYoutubeId: "discogs-id",
        userYoutubeOverrideId: null,
      }),
    ).toBe("watchdog_ref");
  });

  it("buckets info delivery current time", () => {
    expect(resolveInfoDeliveryCurrentTimeBucket(undefined)).toBe("none");
    expect(resolveInfoDeliveryCurrentTimeBucket(Number.NaN)).toBe("none");
    expect(resolveInfoDeliveryCurrentTimeBucket(0)).toBe("zero");
    expect(resolveInfoDeliveryCurrentTimeBucket(0.4)).toBe("positive");
  });

  it("builds watchdog telemetry snapshot for Sentry context", () => {
    const telemetry = resolvePlaybackSkipWatchdogTelemetry({
      nowMs: 12_000,
      documentHidden: false,
      embedSession: {
        ...initialPlaybackEmbedSessionState,
        loadStartedAtMs: 10_000,
        videoUiLoadingCycleStartedAtMs: 10_500,
        loadGeneration: 2,
        loadingTargetVideoId: "yt111",
      },
      pendingPlayFromGesture: true,
      embedWatchdogLoadingRearmCount: 0,
      syncProbeAttemptedBeforeSkip: true,
      watchdogVideoId: "yt111",
      embedVideoId: "yt111",
      discogsMatchedYoutubeId: "yt111",
      userYoutubeOverrideId: null,
      resolvedYoutubeVideoId: "yt111",
      connectionQuality: "fast",
      watchdogMs: 8000,
      playbackSurface: "release_modal",
      playbackHistoryLength: 0,
      upcomingQueueLength: 4,
      similarTailLoading: false,
      priorUnavailableSkipInSession: false,
      lastInfoDeliveryCurrentTime: 1.2,
    });

    expect(telemetry.watchdogSkipKind).toBe("unknown");
    expect(telemetry.confirmGateMissingAtSkip).toBe(false);
    expect(telemetry.playbackSurface).toBe("release_modal");
    expect(telemetry.firstPlayFromIdle).toBe(true);
    expect(telemetry.queueLengthBucket).toBe("2-5");
    expect(telemetry.msSinceVideoUiLoadingCycleStarted).toBe(1500);
    expect(telemetry.syncProbeAttemptedBeforeSkip).toBe(true);
    expect(telemetry.infoDeliveryCurrentTimeBucket).toBe("positive");
  });

  it("sets confirmGateMissingAtSkip when embed load gate is absent", () => {
    expect(
      resolveEmbedConfirmGateMissingAtSkip({
        embedConfirmed: false,
        loadStartedAtMs: 1,
        videoUiLoadingCycleStartedAtMs: null,
      }),
    ).toBe(true);
  });

  it("classifies moderate connection as slow_network kind", () => {
    expect(
      resolvePlaybackWatchdogSkipKind({
        documentHidden: false,
        connectionQuality: "moderate",
        embedWatchdogLoadingRearmCount: 0,
        embedConfirmed: true,
        loadStartedAtMs: 1000,
        videoUiLoadingCycleStartedAtMs: 500,
        loadingTargetVideoId: "aaa",
        watchdogVideoId: "aaa",
        embedVideoId: "aaa",
      }),
    ).toBe("slow_network");
  });

  it("resolves queue length bucket thresholds", () => {
    expect(resolvePlaybackQueueLengthBucket(1)).toBe("1");
    expect(resolvePlaybackQueueLengthBucket(3)).toBe("2-5");
    expect(resolvePlaybackQueueLengthBucket(8)).toBe("6+");
  });

  it("resolvePlaybackSkipSurfaceForSentry prefers playlist and preview", () => {
    expect(
      resolvePlaybackSkipSurfaceForSentry({
        publicPlaylistId: "share-1",
        previewVideoTitle: "Preview",
        lastStartSurface: "collection",
      }),
    ).toBe("public_playlist");

    expect(
      resolvePlaybackSkipSurfaceForSentry({
        lastStartSurface: "dock",
        previewVideoTitle: "Live clip",
      }),
    ).toBe("release_preview");

    expect(
      resolvePlaybackSkipSurfaceForSentry({
        lastStartSurface: "release_modal",
      }),
    ).toBe("release_modal");
  });

  it("resolvePlaybackYoutubeIdSource covers embed override and discogs paths", () => {
    expect(
      resolvePlaybackYoutubeIdSource({
        resolvedYoutubeVideoId: "embed-id",
        watchdogVideoId: "other",
        embedVideoId: "embed-id",
        discogsMatchedYoutubeId: null,
        userYoutubeOverrideId: null,
      }),
    ).toBe("active_embed");

    expect(
      resolvePlaybackYoutubeIdSource({
        resolvedYoutubeVideoId: "override-id",
        watchdogVideoId: null,
        embedVideoId: null,
        discogsMatchedYoutubeId: null,
        userYoutubeOverrideId: "override-id",
      }),
    ).toBe("user_override");

    expect(
      resolvePlaybackYoutubeIdSource({
        resolvedYoutubeVideoId: "discogs-id",
        watchdogVideoId: null,
        embedVideoId: null,
        discogsMatchedYoutubeId: "discogs-id",
        userYoutubeOverrideId: null,
      }),
    ).toBe("discogs_matched");

    expect(
      resolvePlaybackYoutubeIdSource({
        resolvedYoutubeVideoId: "orphan-id",
        watchdogVideoId: "a",
        embedVideoId: "b",
        discogsMatchedYoutubeId: "c",
        userYoutubeOverrideId: "d",
      }),
    ).toBe("unknown");

    expect(
      resolvePlaybackYoutubeIdSource({
        resolvedYoutubeVideoId: "  ",
        watchdogVideoId: null,
        embedVideoId: null,
        discogsMatchedYoutubeId: null,
        userYoutubeOverrideId: null,
      }),
    ).toBeUndefined();
  });

  it("resolvePlaybackWatchdogSkipKind covers rearm and id mismatch", () => {
    expect(
      resolvePlaybackWatchdogSkipKind({
        documentHidden: false,
        embedWatchdogLoadingRearmCount: 1,
        embedConfirmed: true,
        loadStartedAtMs: 1,
        videoUiLoadingCycleStartedAtMs: 1,
        loadingTargetVideoId: "a",
        watchdogVideoId: "a",
        embedVideoId: "a",
      }),
    ).toBe("loading_rearmed");

    expect(
      resolvePlaybackWatchdogSkipKind({
        documentHidden: false,
        embedWatchdogLoadingRearmCount: 0,
        embedConfirmed: true,
        loadStartedAtMs: 1,
        videoUiLoadingCycleStartedAtMs: 1,
        loadingTargetVideoId: "a",
        watchdogVideoId: "b",
        embedVideoId: "c",
      }),
    ).toBe("id_mismatch");
  });

  it("resolvePlaybackSkipWatchdogTelemetry sets track switch grace and prior skip flags", () => {
    const telemetry = resolvePlaybackSkipWatchdogTelemetry({
      nowMs: 5000,
      documentHidden: true,
      embedSession: {
        ...initialPlaybackEmbedSessionState,
        trackSwitchGraceUntilMs: 6000,
        imperativeLoadStartedAtMs: null,
        loadStartedAtMs: null,
      },
      pendingPlayFromGesture: false,
      embedWatchdogLoadingRearmCount: 0,
      syncProbeAttemptedBeforeSkip: false,
      watchdogVideoId: null,
      embedVideoId: null,
      discogsMatchedYoutubeId: null,
      userYoutubeOverrideId: null,
      resolvedYoutubeVideoId: null,
      playbackSurface: "unknown",
      playbackHistoryLength: 2,
      upcomingQueueLength: 0,
      similarTailLoading: true,
      priorUnavailableSkipInSession: true,
      lastInfoDeliveryCurrentTime: undefined,
    });

    expect(telemetry.withinTrackSwitchGrace).toBe(true);
    expect(telemetry.firstPlayFromIdle).toBe(false);
    expect(telemetry.similarTailLoading).toBe(true);
    expect(telemetry.priorUnavailableSkipInSession).toBe(true);
    expect(telemetry.msSinceLoadStarted).toBeUndefined();
    expect(telemetry.watchdogSkipKind).toBe("hidden_tab");
  });
});
