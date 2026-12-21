import { describe, expect, it } from "@jest/globals";
import {
  EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
  EMBED_WATCHDOG_SYNC_PROBE_RECHECK_MS,
  PLAYBACK_EMBED_INITIAL_PRESENTATION_WATCHDOG_GRACE_MS,
  resolveEmbedPlaybackConfirmGateStartedAtMs,
  resolvePlaybackEmbedWatchdogDelayMsWithInitialGrace,
  shouldAcceptEmbedPlayingConfirmation,
  shouldConfirmEmbedPlaybackFromAudibleEmbed,
  shouldConfirmEmbedPlaybackFromWatchdogProgress,
} from "src/utils/playbackEmbedSession";
import * as releasePlaybackEmbedConfirmModule from "src/utils/releasePlaybackEmbedConfirm";
import {
  resolveAudibleEmbedConfirmTransport,
  resolveEmbedPlaybackIntentActive,
  tryAllowAudibleEmbedPlaybackConfirm,
} from "src/utils/releasePlaybackEmbedConfirm";
import {
  YOUTUBE_PLAYER_STATE_PAUSED,
  YOUTUBE_PLAYER_STATE_PLAYING,
} from "src/utils/youtubeIframeEvents";

describe("releasePlaybackEmbedConfirm", () => {
  it("exports only audible confirm orchestration helpers, not playbackEmbedSession symbols", () => {
    expect(
      Object.hasOwn(
        releasePlaybackEmbedConfirmModule,
        "resolveEmbedPlaybackIntentActive",
      ),
    ).toBe(true);
    expect(
      Object.hasOwn(
        releasePlaybackEmbedConfirmModule,
        "EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS",
      ),
    ).toBe(false);
    expect(
      Object.hasOwn(
        releasePlaybackEmbedConfirmModule,
        "shouldConfirmEmbedPlaybackFromAudibleEmbed",
      ),
    ).toBe(false);
  });

  it("EMBED_WATCHDOG_SYNC_PROBE_RECHECK_MS follows confirm playing min in playbackEmbedSession", () => {
    expect(EMBED_WATCHDOG_SYNC_PROBE_RECHECK_MS).toBe(
      EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS + 100,
    );
  });

  it("when session isPlaying is true but the ref has not caught up, playback intent is still active", () => {
    expect(
      resolveEmbedPlaybackIntentActive({
        isPlaying: true,
        isPlayingRefValue: false,
        isPaused: false,
        pendingPlayFromGesture: false,
        awaitingResumeGesture: false,
      }),
    ).toBe(true);
  });

  it("when only pendingPlayFromGesture is set, playback intent is active", () => {
    expect(
      resolveEmbedPlaybackIntentActive({
        isPlaying: false,
        isPlayingRefValue: false,
        isPaused: false,
        pendingPlayFromGesture: true,
        awaitingResumeGesture: false,
      }),
    ).toBe(true);
  });

  it("when resolveAudibleEmbedConfirmTransport sees session isPlaying before the ref catches up, transportSessionActive stays true", () => {
    expect(
      resolveAudibleEmbedConfirmTransport({
        isPlaying: true,
        isPlayingRefValue: false,
        isPaused: false,
        pendingPlayFromGesture: false,
        awaitingResumeGesture: false,
      }),
    ).toEqual({
      playbackIntentActive: true,
      transportSessionActive: true,
    });
  });

  it("when resolveAudibleEmbedConfirmTransport sees only pendingPlayFromGesture, transportSessionActive stays true", () => {
    expect(
      resolveAudibleEmbedConfirmTransport({
        isPlaying: false,
        isPlayingRefValue: false,
        isPaused: false,
        pendingPlayFromGesture: true,
        awaitingResumeGesture: false,
      }),
    ).toEqual({
      playbackIntentActive: true,
      transportSessionActive: true,
    });
  });

  it("rejects PLAYING confirmation immediately after embed load started", () => {
    const startedAt = 1000;

    expect(
      shouldAcceptEmbedPlayingConfirmation({
        embedLoadStartedAtMs: startedAt,
        nowMs: startedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS - 1,
      }),
    ).toBe(false);
  });

  it("accepts PLAYING confirmation after the post-load delay", () => {
    const startedAt = 1000;

    expect(
      shouldAcceptEmbedPlayingConfirmation({
        embedLoadStartedAtMs: startedAt,
        nowMs: startedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
      }),
    ).toBe(true);
  });

  it("rejects PLAYING confirmation when imperative embed load never started", () => {
    expect(
      shouldAcceptEmbedPlayingConfirmation({
        embedLoadStartedAtMs: null,
        nowMs: 5000,
      }),
    ).toBe(false);
  });

  it("when infoDelivery currentTime is advancing, confirms embed playback before watchdog skip", () => {
    const startedAt = 2000;
    const afterGate = startedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS;

    expect(
      shouldConfirmEmbedPlaybackFromWatchdogProgress({
        embedPlaybackConfirmed: false,
        lastInfoDeliveryCurrentTime: 1.5,
        isPlaying: true,
        isPaused: false,
        imperativeEmbedLoadStartedAtMs: startedAt,
        nowMs: afterGate,
      }),
    ).toBe(true);
  });

  it("when infoDelivery never reported progress, does not confirm from watchdog progress alone", () => {
    const startedAt = 2000;
    const afterGate = startedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS;

    expect(
      shouldConfirmEmbedPlaybackFromWatchdogProgress({
        embedPlaybackConfirmed: false,
        lastInfoDeliveryCurrentTime: undefined,
        isPlaying: true,
        isPaused: false,
        imperativeEmbedLoadStartedAtMs: startedAt,
        nowMs: afterGate,
      }),
    ).toBe(false);
  });

  it("resolveEmbedPlaybackConfirmGateStartedAtMs prefers imperative load over video UI loading cycle", () => {
    expect(
      resolveEmbedPlaybackConfirmGateStartedAtMs({
        imperativeEmbedLoadStartedAtMs: 100,
        videoUiLoadingCycleStartedAtMs: 200,
      }),
    ).toBe(100);
    expect(
      resolveEmbedPlaybackConfirmGateStartedAtMs({
        imperativeEmbedLoadStartedAtMs: null,
        videoUiLoadingCycleStartedAtMs: 200,
      }),
    ).toBe(200);
  });

  it("resolveEmbedPlaybackConfirmGateStartedAtMs falls back to embed load started after UI loading clear", () => {
    expect(
      resolveEmbedPlaybackConfirmGateStartedAtMs({
        imperativeEmbedLoadStartedAtMs: null,
        videoUiLoadingCycleStartedAtMs: null,
        embedLoadStartedAtMs: 500,
      }),
    ).toBe(500);
  });

  it("shouldConfirmEmbedPlaybackFromAudibleEmbed rejects PAUSED even when currentTime is positive", () => {
    expect(
      shouldConfirmEmbedPlaybackFromAudibleEmbed({
        gateStartedAtMs: null,
        nowMs: 9000,
        isPlaying: true,
        isPaused: false,
        playerState: YOUTUBE_PLAYER_STATE_PAUSED,
        infoDeliveryCurrentTime: 1.2,
      }),
    ).toBe(false);
  });

  it("shouldConfirmEmbedPlaybackFromAudibleEmbed accepts PLAYING after the confirm gate", () => {
    const gateStartedAt = 1000;

    expect(
      shouldConfirmEmbedPlaybackFromAudibleEmbed({
        gateStartedAtMs: gateStartedAt,
        nowMs: gateStartedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
        isPlaying: true,
        isPaused: false,
        playerState: YOUTUBE_PLAYER_STATE_PLAYING,
      }),
    ).toBe(true);
  });

  it("shouldConfirmEmbedPlaybackFromAudibleEmbed accepts advancing currentTime without onStateChange PLAYING", () => {
    const gateStartedAt = 1000;

    expect(
      shouldConfirmEmbedPlaybackFromAudibleEmbed({
        gateStartedAtMs: gateStartedAt,
        nowMs: gateStartedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
        isPlaying: true,
        isPaused: false,
        infoDeliveryCurrentTime: 0.4,
        previousInfoDeliveryCurrentTime: 0.2,
      }),
    ).toBe(true);
  });

  it("shouldConfirmEmbedPlaybackFromAudibleEmbed uses video UI loading cycle when imperative load timestamp is missing", () => {
    const cycleStartedAt = 2000;

    expect(
      shouldConfirmEmbedPlaybackFromAudibleEmbed({
        gateStartedAtMs: cycleStartedAt,
        nowMs: cycleStartedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
        isPlaying: true,
        isPaused: false,
        playerState: YOUTUBE_PLAYER_STATE_PLAYING,
      }),
    ).toBe(true);
  });

  it("shouldConfirmEmbedPlaybackFromAudibleEmbed does not confirm from cached progress when confirm gate timestamp is missing", () => {
    expect(
      shouldConfirmEmbedPlaybackFromAudibleEmbed({
        gateStartedAtMs: null,
        nowMs: 9000,
        isPlaying: true,
        isPaused: false,
      }),
    ).toBe(false);
  });

  it("resolvePlaybackEmbedWatchdogDelayMsWithInitialGrace adds grace only while initial presentation is pending", () => {
    expect(
      resolvePlaybackEmbedWatchdogDelayMsWithInitialGrace({
        baseDelayMs: 5000,
        initialPresentationGracePending: true,
      }),
    ).toBe(5000 + PLAYBACK_EMBED_INITIAL_PRESENTATION_WATCHDOG_GRACE_MS);

    expect(
      resolvePlaybackEmbedWatchdogDelayMsWithInitialGrace({
        baseDelayMs: 5000,
        initialPresentationGracePending: false,
      }),
    ).toBe(5000);
  });

  it("tryAllowAudibleEmbedPlaybackConfirm accepts PLAYING after gate when not in video UI loading", () => {
    const imperativeStartedAt = 1000;
    const nowMs = imperativeStartedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS;

    expect(
      tryAllowAudibleEmbedPlaybackConfirm({
        imperativeEmbedLoadStartedAtMs: imperativeStartedAt,
        videoUiLoadingCycleStartedAtMs: null,
        nowMs,
        transportSessionActive: true,
        transportPaused: false,
        isPlaybackVideoUiLoading: false,
        loadingTargetVideoId: null,
        activeVideoId: "yt-a",
        embedVideoId: "yt-a",
        transitionTargetVideoId: null,
        watchdogVideoId: "yt-a",
        audibleSignal: {
          playerState: YOUTUBE_PLAYER_STATE_PLAYING,
        },
      }),
    ).toBe(true);
  });

  it("tryAllowAudibleEmbedPlaybackConfirm with provider watchdog-progress path confirms when infoDelivery advanced", () => {
    const startedAt = 2000;
    const nowMs = startedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS;

    expect(
      tryAllowAudibleEmbedPlaybackConfirm({
        imperativeEmbedLoadStartedAtMs: startedAt,
        videoUiLoadingCycleStartedAtMs: null,
        nowMs,
        transportSessionActive: true,
        transportPaused: false,
        lastInfoDeliveryCurrentTime: 1.25,
        includeWatchdogProgressSignal: true,
        isPlaybackVideoUiLoading: false,
        loadingTargetVideoId: null,
        activeVideoId: "yt-b",
        embedVideoId: "yt-b",
        transitionTargetVideoId: null,
        watchdogVideoId: "yt-b",
      }),
    ).toBe(true);
  });

  it("tryAllowAudibleEmbedPlaybackConfirm requires loading alignment when video UI loading is active", () => {
    const startedAt = 3000;
    const nowMs = startedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS;
    const videoId = "yt-loading";

    expect(
      tryAllowAudibleEmbedPlaybackConfirm({
        imperativeEmbedLoadStartedAtMs: startedAt,
        videoUiLoadingCycleStartedAtMs: startedAt,
        nowMs,
        transportSessionActive: true,
        transportPaused: false,
        isPlaybackVideoUiLoading: true,
        loadingTargetVideoId: videoId,
        activeVideoId: "stale",
        embedVideoId: videoId,
        transitionTargetVideoId: null,
        watchdogVideoId: videoId,
        audibleSignal: {
          playerState: YOUTUBE_PLAYER_STATE_PLAYING,
        },
      }),
    ).toBe(true);

    expect(
      tryAllowAudibleEmbedPlaybackConfirm({
        imperativeEmbedLoadStartedAtMs: startedAt,
        videoUiLoadingCycleStartedAtMs: startedAt,
        nowMs,
        transportSessionActive: true,
        transportPaused: false,
        isPlaybackVideoUiLoading: true,
        loadingTargetVideoId: videoId,
        activeVideoId: "stale",
        embedVideoId: "other",
        transitionTargetVideoId: null,
        watchdogVideoId: videoId,
        audibleSignal: {
          playerState: YOUTUBE_PLAYER_STATE_PLAYING,
        },
      }),
    ).toBe(false);
  });
});
