import { describe, expect, it } from "@jest/globals";
import {
  EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
  initialPlaybackEmbedSessionState,
  reducePlaybackEmbedSession,
  resolveLastInfoDeliveryCurrentTimeAfterInfo,
  selectEmbedPlaybackConfirmed,
  selectEmbedWatchdogArmedDelayMs,
  selectEmbedWatchdogInitialPresentationGracePending,
  selectEmbedWatchdogLoadingRearmCount,
  selectEmbedWatchdogSyncProbeAttempted,
  selectEmbedWatchdogVideoId,
  selectShouldAttemptPlayFromGestureDuringHiddenPoll,
  selectShouldRunHiddenTabPlayerStatePoll,
  selectShouldRunVisibleTabAudibleSyncPoll,
  selectShouldRunVisibleTabPlaybackProgressSyncPoll,
  selectTabVisibleRecoveryEpoch,
  selectTabVisibleSyncConfirmDueAtMs,
  selectTabVisibleWatchdogArmDueAtMs,
  shouldAcceptEmbedPlayingConfirmation,
  tryConfirmPlaybackEmbedFromSignal,
} from "src/utils/playbackEmbedSession";
import {
  YOUTUBE_PLAYER_STATE_PAUSED,
  YOUTUBE_PLAYER_STATE_PLAYING,
} from "src/utils/youtubeIframeEvents";

describe("playbackEmbedSession", () => {
  it("resolveLastInfoDeliveryCurrentTimeAfterInfo returns next when prior time is unset", () => {
    expect(
      resolveLastInfoDeliveryCurrentTimeAfterInfo({
        previous: undefined,
        next: 0.029,
        embedPlaybackConfirmed: false,
      }),
    ).toBe(0.029);
  });

  it("resolveLastInfoDeliveryCurrentTimeAfterInfo keeps the peak time until embed is confirmed", () => {
    expect(
      resolveLastInfoDeliveryCurrentTimeAfterInfo({
        previous: 0.029,
        next: 0,
        embedPlaybackConfirmed: false,
      }),
    ).toBe(0.029);

    expect(
      resolveLastInfoDeliveryCurrentTimeAfterInfo({
        previous: 1,
        next: 5,
        embedPlaybackConfirmed: false,
      }),
    ).toBe(5);
  });

  it("resolveLastInfoDeliveryCurrentTimeAfterInfo follows embed progress after confirm", () => {
    expect(
      resolveLastInfoDeliveryCurrentTimeAfterInfo({
        previous: 12,
        next: 3,
        embedPlaybackConfirmed: true,
      }),
    ).toBe(3);
  });

  it("runs hidden-tab player-state poll while transport session is active, including when transport is paused", () => {
    expect(
      selectShouldRunHiddenTabPlayerStatePoll({
        transportSessionActive: true,
        documentHidden: true,
        transportPaused: true,
        withinTrackSwitchGrace: false,
      }),
    ).toBe(true);

    expect(
      selectShouldRunHiddenTabPlayerStatePoll({
        transportSessionActive: true,
        documentHidden: true,
        transportPaused: false,
        withinTrackSwitchGrace: false,
      }),
    ).toBe(true);
  });

  it("does not run hidden-tab poll when transport session is inactive", () => {
    expect(
      selectShouldRunHiddenTabPlayerStatePoll({
        transportSessionActive: false,
        documentHidden: true,
        transportPaused: false,
        withinTrackSwitchGrace: false,
      }),
    ).toBe(false);
  });

  it("does not run hidden-tab poll when the document is visible", () => {
    expect(
      selectShouldRunHiddenTabPlayerStatePoll({
        transportSessionActive: true,
        documentHidden: false,
        transportPaused: false,
        withinTrackSwitchGrace: false,
      }),
    ).toBe(false);
  });

  it("retries playVideo from hidden poll only during track-switch grace while transport is playing", () => {
    expect(
      selectShouldAttemptPlayFromGestureDuringHiddenPoll({
        transportSessionActive: true,
        documentHidden: true,
        transportPaused: false,
        withinTrackSwitchGrace: true,
      }),
    ).toBe(true);

    expect(
      selectShouldAttemptPlayFromGestureDuringHiddenPoll({
        transportSessionActive: true,
        documentHidden: true,
        transportPaused: true,
        withinTrackSwitchGrace: true,
      }),
    ).toBe(false);

    expect(
      selectShouldAttemptPlayFromGestureDuringHiddenPoll({
        transportSessionActive: true,
        documentHidden: false,
        transportPaused: false,
        withinTrackSwitchGrace: true,
      }),
    ).toBe(false);
  });

  it("polls audible embed sync on a visible tab while transport is playing and embed is unconfirmed", () => {
    expect(
      selectShouldRunVisibleTabAudibleSyncPoll({
        transportSessionActive: true,
        transportPaused: false,
        videoUiLoading: true,
        embedConfirmed: false,
        documentHidden: false,
      }),
    ).toBe(true);

    expect(
      selectShouldRunVisibleTabAudibleSyncPoll({
        transportSessionActive: true,
        transportPaused: false,
        videoUiLoading: false,
        embedConfirmed: false,
        documentHidden: false,
      }),
    ).toBe(true);

    expect(
      selectShouldRunVisibleTabAudibleSyncPoll({
        transportSessionActive: true,
        transportPaused: true,
        videoUiLoading: true,
        embedConfirmed: false,
        documentHidden: false,
      }),
    ).toBe(false);

    expect(
      selectShouldRunVisibleTabAudibleSyncPoll({
        transportSessionActive: true,
        transportPaused: false,
        videoUiLoading: false,
        embedConfirmed: true,
        documentHidden: false,
      }),
    ).toBe(false);

    expect(
      selectShouldRunVisibleTabAudibleSyncPoll({
        transportSessionActive: true,
        transportPaused: false,
        videoUiLoading: true,
        embedConfirmed: true,
        documentHidden: false,
      }),
    ).toBe(false);
  });

  it("polls playback progress sync on a visible tab while transport is playing, including after embed confirm", () => {
    expect(
      selectShouldRunVisibleTabPlaybackProgressSyncPoll({
        transportSessionActive: true,
        transportPaused: false,
        documentHidden: false,
      }),
    ).toBe(true);

    expect(
      selectShouldRunVisibleTabPlaybackProgressSyncPoll({
        transportSessionActive: true,
        transportPaused: true,
        documentHidden: false,
      }),
    ).toBe(false);

    expect(
      selectShouldRunVisibleTabPlaybackProgressSyncPoll({
        transportSessionActive: false,
        transportPaused: false,
        documentHidden: false,
      }),
    ).toBe(false);
  });

  it("keeps embed confirmed when the same video posts another load started", () => {
    const confirmed = reducePlaybackEmbedSession(
      {
        ...initialPlaybackEmbedSessionState,
        loadVideoId: "video-a",
        embedConfirmed: true,
        loadGeneration: 1,
        loadStartedAtMs: 100,
      },
      { type: "embed/load/started", videoId: "video-a", nowMs: 200 },
    );

    expect(confirmed.embedConfirmed).toBe(true);
    expect(confirmed.loadStartedAtMs).toBe(200);
  });

  it("resets confirmation when a new embed load starts for a different video id", () => {
    const afterFirstLoad = reducePlaybackEmbedSession(
      {
        ...initialPlaybackEmbedSessionState,
        loadVideoId: "video-a",
        embedConfirmed: true,
        loadGeneration: 1,
      },
      { type: "embed/load/started", videoId: "video-b", nowMs: 1000 },
    );

    expect(afterFirstLoad.loadVideoId).toBe("video-b");
    expect(afterFirstLoad.embedConfirmed).toBe(false);
    expect(afterFirstLoad.loadGeneration).toBe(2);
    expect(afterFirstLoad.loadStartedAtMs).toBe(1000);
  });

  it("marks embed confirmed for the active load video id", () => {
    const loading = reducePlaybackEmbedSession(
      initialPlaybackEmbedSessionState,
      {
        type: "embed/load/started",
        videoId: "video-a",
        nowMs: 500,
      },
    );

    const confirmed = reducePlaybackEmbedSession(loading, {
      type: "embed/load/confirmed",
      videoId: "video-a",
    });

    expect(confirmed.embedConfirmed).toBe(true);
    expect(confirmed.loadVideoId).toBe("video-a");
  });

  it("confirms audible playback via embed load started after UI loading gate refs are cleared", () => {
    const startedAt = 1000;
    const afterGate = startedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS;

    const cleared = reducePlaybackEmbedSession(
      {
        ...initialPlaybackEmbedSessionState,
        loadStartedAtMs: startedAt,
        imperativeLoadStartedAtMs: 900,
        videoUiLoadingCycleStartedAtMs: 800,
      },
      { type: "embed/ui-loading/cleared" },
    );

    expect(cleared.imperativeLoadStartedAtMs).toBe(null);
    expect(cleared.loadStartedAtMs).toBe(startedAt);

    expect(
      tryConfirmPlaybackEmbedFromSignal({
        signal: {
          kind: "audible",
          playerState: YOUTUBE_PLAYER_STATE_PLAYING,
        },
        imperativeEmbedLoadStartedAtMs: null,
        videoUiLoadingCycleStartedAtMs: null,
        embedLoadStartedAtMs: cleared.loadStartedAtMs,
        nowMs: afterGate,
        transportSessionActive: true,
        transportPaused: false,
      }),
    ).toBe(true);
  });

  it("rejects audible confirm before the post-load gate elapses", () => {
    const startedAt = 1000;

    expect(
      tryConfirmPlaybackEmbedFromSignal({
        signal: {
          kind: "audible",
          playerState: YOUTUBE_PLAYER_STATE_PLAYING,
        },
        imperativeEmbedLoadStartedAtMs: startedAt,
        videoUiLoadingCycleStartedAtMs: null,
        nowMs: startedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS - 1,
        transportSessionActive: true,
        transportPaused: false,
      }),
    ).toBe(false);

    expect(
      shouldAcceptEmbedPlayingConfirmation({
        embedLoadStartedAtMs: startedAt,
        nowMs: startedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
      }),
    ).toBe(true);
  });

  it("does not treat paused info-delivery as audible confirm even when currentTime is positive", () => {
    expect(
      tryConfirmPlaybackEmbedFromSignal({
        signal: {
          kind: "info-delivery",
          info: { currentTime: 1.2, playerState: YOUTUBE_PLAYER_STATE_PAUSED },
        },
        imperativeEmbedLoadStartedAtMs: null,
        videoUiLoadingCycleStartedAtMs: null,
        nowMs: 9000,
        transportSessionActive: true,
        transportPaused: false,
        lastInfoDeliveryCurrentTime: 1.2,
      }),
    ).toBe(false);
  });

  it("confirms from info-delivery and audible signals through the same gate", () => {
    const startedAt = 2000;
    const afterGate = startedAt + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS;

    expect(
      tryConfirmPlaybackEmbedFromSignal({
        signal: {
          kind: "info-delivery",
          info: { currentTime: 0.4 },
          previousCurrentTime: 0.2,
        },
        imperativeEmbedLoadStartedAtMs: startedAt,
        videoUiLoadingCycleStartedAtMs: null,
        nowMs: afterGate,
        transportSessionActive: true,
        transportPaused: false,
      }),
    ).toBe(true);

    expect(
      tryConfirmPlaybackEmbedFromSignal({
        signal: { kind: "watchdog-progress" },
        imperativeEmbedLoadStartedAtMs: startedAt,
        nowMs: afterGate,
        transportSessionActive: true,
        transportPaused: false,
        embedPlaybackConfirmed: false,
        lastInfoDeliveryCurrentTime: 1.5,
      }),
    ).toBe(true);
  });

  it("does not watchdog-progress confirm from stale currentTime without an embed load gate", () => {
    expect(
      tryConfirmPlaybackEmbedFromSignal({
        signal: { kind: "watchdog-progress" },
        imperativeEmbedLoadStartedAtMs: null,
        nowMs: 9000,
        transportSessionActive: true,
        transportPaused: false,
        embedPlaybackConfirmed: false,
        lastInfoDeliveryCurrentTime: 151.2,
      }),
    ).toBe(false);
  });

  it("selectEmbedPlaybackConfirmed reads embedConfirmed from session state", () => {
    expect(
      selectEmbedPlaybackConfirmed({
        ...initialPlaybackEmbedSessionState,
        embedConfirmed: true,
      }),
    ).toBe(true);
  });

  it("embed/session/reset returns initial embed session state", () => {
    const dirty = reducePlaybackEmbedSession(initialPlaybackEmbedSessionState, {
      type: "embed/playback/confirmed",
    });
    const reset = reducePlaybackEmbedSession(dirty, {
      type: "embed/session/reset",
    });

    expect(reset).toEqual(initialPlaybackEmbedSessionState);
  });

  it("clears loading timestamps on full ui-loading clear but preserves them on spinner-only clear", () => {
    const loading = reducePlaybackEmbedSession(
      initialPlaybackEmbedSessionState,
      {
        type: "embed/ui-loading/began",
        nowMs: 100,
      },
    );
    const withImperative = reducePlaybackEmbedSession(loading, {
      type: "embed/imperative-load/started",
      nowMs: 200,
    });

    const spinnerOnly = reducePlaybackEmbedSession(withImperative, {
      type: "embed/ui-loading/spinner-cleared",
    });

    expect(spinnerOnly.videoUiLoading).toBe(false);
    expect(spinnerOnly.imperativeLoadStartedAtMs).toBe(200);
    expect(spinnerOnly.videoUiLoadingCycleStartedAtMs).toBe(100);

    const fullyCleared = reducePlaybackEmbedSession(withImperative, {
      type: "embed/ui-loading/cleared",
    });

    expect(fullyCleared.imperativeLoadStartedAtMs).toBe(null);
    expect(fullyCleared.videoUiLoadingCycleStartedAtMs).toBe(null);
  });

  it("embed/watchdog/prepare-load sets target video and resets probe rearm state", () => {
    const probed = reducePlaybackEmbedSession(
      initialPlaybackEmbedSessionState,
      {
        type: "embed/watchdog/sync-probe-marked",
      },
    );
    const rearms = reducePlaybackEmbedSession(probed, {
      type: "embed/watchdog/loading-rearm-increment",
    });

    const prepared = reducePlaybackEmbedSession(rearms, {
      type: "embed/watchdog/prepare-load",
      videoId: "yt-arm",
    });

    expect(selectEmbedWatchdogVideoId(prepared)).toBe("yt-arm");
    expect(selectEmbedWatchdogSyncProbeAttempted(prepared)).toBe(false);
    expect(selectEmbedWatchdogLoadingRearmCount(prepared)).toBe(0);
    expect(selectEmbedWatchdogInitialPresentationGracePending(prepared)).toBe(
      true,
    );
    expect(selectEmbedWatchdogArmedDelayMs(prepared)).toBe(null);
  });

  it("embed/watchdog/armed and confirm-cleanup update armed delay and probe flags", () => {
    let session = reducePlaybackEmbedSession(initialPlaybackEmbedSessionState, {
      type: "embed/watchdog/armed",
      delayMs: 5000,
    });
    session = reducePlaybackEmbedSession(session, {
      type: "embed/watchdog/sync-probe-marked",
    });
    session = reducePlaybackEmbedSession(session, {
      type: "embed/watchdog/loading-rearm-increment",
    });

    expect(selectEmbedWatchdogArmedDelayMs(session)).toBe(5000);
    expect(selectEmbedWatchdogSyncProbeAttempted(session)).toBe(true);
    expect(selectEmbedWatchdogLoadingRearmCount(session)).toBe(1);

    session = reducePlaybackEmbedSession(session, {
      type: "embed/watchdog/confirm-cleanup",
    });

    expect(selectEmbedWatchdogArmedDelayMs(session)).toBe(null);
    expect(selectEmbedWatchdogSyncProbeAttempted(session)).toBe(false);
    expect(selectEmbedWatchdogLoadingRearmCount(session)).toBe(0);
  });

  it("embed/load/started for a new upload clears watchdog probe and rearm count", () => {
    const probed = reducePlaybackEmbedSession(
      initialPlaybackEmbedSessionState,
      {
        type: "embed/load/started",
        videoId: "first",
        nowMs: 100,
      },
    );
    const withProbe = reducePlaybackEmbedSession(probed, {
      type: "embed/watchdog/sync-probe-marked",
    });
    const withRearm = reducePlaybackEmbedSession(withProbe, {
      type: "embed/watchdog/loading-rearm-increment",
    });

    const switched = reducePlaybackEmbedSession(withRearm, {
      type: "embed/load/started",
      videoId: "second",
      nowMs: 200,
    });

    expect(selectEmbedWatchdogSyncProbeAttempted(switched)).toBe(false);
    expect(selectEmbedWatchdogLoadingRearmCount(switched)).toBe(0);
  });

  it("embed/tab-visible recovery events bump epoch and clear schedules", () => {
    const scheduled = reducePlaybackEmbedSession(
      initialPlaybackEmbedSessionState,
      {
        type: "embed/tab-visible/recovery-scheduled",
        syncConfirmDueAtMs: 1250,
        watchdogArmDueAtMs: 1500,
      },
    );

    expect(selectTabVisibleRecoveryEpoch(scheduled)).toBe(1);
    expect(selectTabVisibleSyncConfirmDueAtMs(scheduled)).toBe(1250);
    expect(selectTabVisibleWatchdogArmDueAtMs(scheduled)).toBe(1500);

    const cleared = reducePlaybackEmbedSession(scheduled, {
      type: "embed/tab-visible/schedules-cleared",
    });

    expect(selectTabVisibleRecoveryEpoch(cleared)).toBe(1);
    expect(selectTabVisibleSyncConfirmDueAtMs(cleared)).toBe(null);

    const hidden = reducePlaybackEmbedSession(cleared, {
      type: "embed/tab-visible/document-hidden",
    });

    expect(selectTabVisibleRecoveryEpoch(hidden)).toBe(2);
    expect(selectTabVisibleWatchdogArmDueAtMs(hidden)).toBe(null);
  });

  it("ignores confirm for a stale video id after load generation moved on", () => {
    const loading = reducePlaybackEmbedSession(
      initialPlaybackEmbedSessionState,
      {
        type: "embed/load/started",
        videoId: "video-a",
        nowMs: 500,
      },
    );

    const switched = reducePlaybackEmbedSession(loading, {
      type: "embed/load/started",
      videoId: "video-b",
      nowMs: 600,
    });

    const staleConfirm = reducePlaybackEmbedSession(switched, {
      type: "embed/load/confirmed",
      videoId: "video-a",
    });

    expect(staleConfirm.embedConfirmed).toBe(false);
    expect(staleConfirm.loadVideoId).toBe("video-b");
  });
});
