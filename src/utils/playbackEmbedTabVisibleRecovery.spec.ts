import { describe, expect, it } from "@jest/globals";
import { EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS } from "src/utils/releasePlaybackEmbedConfirm";
import {
  PLAYBACK_EMBED_TAB_VISIBLE_SYNC_CONFIRM_DELAY_MS,
  resolveTabVisibleRecoverySchedule,
  shouldHonorTabVisibleRecoveryTimer,
} from "src/utils/playbackEmbedTabVisibleRecovery";

describe("playbackEmbedTabVisibleRecovery", () => {
  it("resolveTabVisibleRecoverySchedule sets sync confirm delay and optional watchdog arm", () => {
    const nowMs = 10_000;

    expect(
      resolveTabVisibleRecoverySchedule({
        nowMs,
        deferWatchdogArm: false,
      }),
    ).toEqual({
      syncConfirmDueAtMs:
        nowMs + PLAYBACK_EMBED_TAB_VISIBLE_SYNC_CONFIRM_DELAY_MS,
      watchdogArmDueAtMs: null,
    });

    expect(
      resolveTabVisibleRecoverySchedule({
        nowMs,
        deferWatchdogArm: true,
      }),
    ).toEqual({
      syncConfirmDueAtMs:
        nowMs + PLAYBACK_EMBED_TAB_VISIBLE_SYNC_CONFIRM_DELAY_MS,
      watchdogArmDueAtMs: nowMs + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
    });
  });

  it("shouldHonorTabVisibleRecoveryTimer rejects stale epoch or cleared due time", () => {
    expect(
      shouldHonorTabVisibleRecoveryTimer({
        sessionEpoch: 2,
        scheduledEpoch: 2,
        dueAtMs: 500,
        expectedDueAtMs: 500,
      }),
    ).toBe(true);

    expect(
      shouldHonorTabVisibleRecoveryTimer({
        sessionEpoch: 3,
        scheduledEpoch: 2,
        dueAtMs: 500,
        expectedDueAtMs: 500,
      }),
    ).toBe(false);

    expect(
      shouldHonorTabVisibleRecoveryTimer({
        sessionEpoch: 2,
        scheduledEpoch: 2,
        dueAtMs: null,
        expectedDueAtMs: 500,
      }),
    ).toBe(false);
  });
});
