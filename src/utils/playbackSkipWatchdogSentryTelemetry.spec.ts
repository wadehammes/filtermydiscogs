import { describe, expect, it } from "@jest/globals";
import { initialPlaybackEmbedSessionState } from "src/utils/playbackEmbedSession";
import {
  resolveInfoDeliveryCurrentTimeBucket,
  resolvePlaybackQueueLengthBucket,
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

  it("classifies hidden tab when confirm gate heuristics do not apply", () => {
    expect(
      resolvePlaybackWatchdogSkipKind({
        documentHidden: true,
        embedWatchdogLoadingRearmCount: 2,
        embedConfirmed: false,
        loadStartedAtMs: null,
        videoUiLoadingCycleStartedAtMs: 1000,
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
    expect(telemetry.playbackSurface).toBe("release_modal");
    expect(telemetry.firstPlayFromIdle).toBe(true);
    expect(telemetry.queueLengthBucket).toBe("2-5");
    expect(telemetry.msSinceVideoUiLoadingCycleStarted).toBe(1500);
    expect(telemetry.syncProbeAttemptedBeforeSkip).toBe(true);
    expect(telemetry.infoDeliveryCurrentTimeBucket).toBe("positive");
  });

  it("resolves queue length bucket thresholds", () => {
    expect(resolvePlaybackQueueLengthBucket(1)).toBe("1");
    expect(resolvePlaybackQueueLengthBucket(3)).toBe("2-5");
    expect(resolvePlaybackQueueLengthBucket(8)).toBe("6+");
  });
});
