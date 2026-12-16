import { ADMIN_PULSE_FEED_LIMIT } from "src/constants/adminPulse.constants";
import type { AdminPulseEvent } from "src/types/dashboard.types";

const timestampToIso = (value: unknown): string =>
  new Date(value as string | Date).toISOString();

const timestampToEpochMs = (value: unknown): number =>
  new Date(value as string | Date).getTime();

export const resolveLatestPlaybackTimestampIso = ({
  lastPlayedAt,
  lastListenedAt,
  fallbackIso,
}: {
  lastPlayedAt: unknown;
  lastListenedAt: unknown;
  fallbackIso: string;
}): string => {
  const lastPlayedMs = lastPlayedAt ? timestampToEpochMs(lastPlayedAt) : 0;
  const lastListenedMs = lastListenedAt
    ? timestampToEpochMs(lastListenedAt)
    : 0;

  if (lastPlayedMs >= lastListenedMs && lastPlayedAt != null) {
    return timestampToIso(lastPlayedAt);
  }

  if (lastListenedAt != null) {
    return timestampToIso(lastListenedAt);
  }

  if (lastPlayedAt != null) {
    return timestampToIso(lastPlayedAt);
  }

  return fallbackIso;
};

export const sortAndCapAdminPulseEvents = (
  events: AdminPulseEvent[],
  limit: number = ADMIN_PULSE_FEED_LIMIT,
): AdminPulseEvent[] =>
  [...events]
    .sort((left, right) => right.occurredAt.localeCompare(left.occurredAt))
    .slice(0, limit);

export type RecentPlaybackTrackRow = {
  lastListenedAt: unknown;
  lastPlayedAt: unknown;
};

export const sortAndCapRecentPlaybackRows = <T extends RecentPlaybackTrackRow>(
  rows: T[],
  limit: number,
  fallbackIso: string,
): T[] =>
  [...rows]
    .sort((left, right) => {
      const leftIso = resolveLatestPlaybackTimestampIso({
        lastPlayedAt: left.lastPlayedAt,
        lastListenedAt: left.lastListenedAt,
        fallbackIso,
      });
      const rightIso = resolveLatestPlaybackTimestampIso({
        lastPlayedAt: right.lastPlayedAt,
        lastListenedAt: right.lastListenedAt,
        fallbackIso,
      });

      return rightIso.localeCompare(leftIso);
    })
    .slice(0, limit);
