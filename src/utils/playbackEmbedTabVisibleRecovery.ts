import { EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS } from "src/utils/releasePlaybackEmbedConfirm";

export const PLAYBACK_EMBED_TAB_VISIBLE_SYNC_CONFIRM_DELAY_MS = 250;

export const resolveTabVisibleRecoverySchedule = ({
  nowMs,
  deferWatchdogArm,
}: {
  nowMs: number;
  deferWatchdogArm: boolean;
}): {
  syncConfirmDueAtMs: number;
  watchdogArmDueAtMs: number | null;
} => ({
  syncConfirmDueAtMs:
    nowMs + PLAYBACK_EMBED_TAB_VISIBLE_SYNC_CONFIRM_DELAY_MS,
  watchdogArmDueAtMs: deferWatchdogArm
    ? nowMs + EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS
    : null,
});

export const shouldHonorTabVisibleRecoveryTimer = ({
  sessionEpoch,
  scheduledEpoch,
  dueAtMs,
  expectedDueAtMs,
}: {
  sessionEpoch: number;
  scheduledEpoch: number;
  dueAtMs: number | null;
  expectedDueAtMs: number;
}): boolean =>
  sessionEpoch === scheduledEpoch && dueAtMs === expectedDueAtMs;
