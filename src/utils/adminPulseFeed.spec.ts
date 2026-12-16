import { describe, expect, it } from "@jest/globals";
import type { AdminPulseEvent } from "src/types/dashboard.types";
import {
  resolveLatestPlaybackTimestampIso,
  sortAndCapAdminPulseEvents,
  sortAndCapRecentPlaybackRows,
} from "src/utils/adminPulseFeed";

const eventAt = (occurredAt: string, id: string): AdminPulseEvent => ({
  id,
  kind: "signup",
  occurredAt,
  username: "djwade",
  userId: 1,
});

describe("resolveLatestPlaybackTimestampIso", () => {
  it("when listen is newer than play, uses lastListenedAt", () => {
    expect(
      resolveLatestPlaybackTimestampIso({
        lastPlayedAt: "2026-01-01T10:00:00.000Z",
        lastListenedAt: "2026-01-01T11:00:00.000Z",
        fallbackIso: "2026-01-01T09:00:00.000Z",
      }),
    ).toBe("2026-01-01T11:00:00.000Z");
  });

  it("when both timestamps are absent, returns fallbackIso", () => {
    expect(
      resolveLatestPlaybackTimestampIso({
        lastPlayedAt: null,
        lastListenedAt: null,
        fallbackIso: "2026-01-01T09:00:00.000Z",
      }),
    ).toBe("2026-01-01T09:00:00.000Z");
  });

  it("when play is newer than listen, uses lastPlayedAt", () => {
    expect(
      resolveLatestPlaybackTimestampIso({
        lastPlayedAt: "2026-01-01T12:00:00.000Z",
        lastListenedAt: "2026-01-01T11:00:00.000Z",
        fallbackIso: "2026-01-01T09:00:00.000Z",
      }),
    ).toBe("2026-01-01T12:00:00.000Z");
  });
});

describe("sortAndCapRecentPlaybackRows", () => {
  it("when listen is newer than play, ranks that row above an older play-only row", () => {
    const capped = sortAndCapRecentPlaybackRows(
      [
        {
          id: "stale-play",
          lastPlayedAt: "2026-01-01T12:00:00.000Z",
          lastListenedAt: null,
        },
        {
          id: "fresh-listen",
          lastPlayedAt: "2026-01-01T10:00:00.000Z",
          lastListenedAt: "2026-01-01T13:00:00.000Z",
        },
      ],
      1,
      "2026-01-01T09:00:00.000Z",
    );

    expect(capped.map((row) => row.id)).toEqual(["fresh-listen"]);
  });
});

describe("sortAndCapAdminPulseEvents", () => {
  it("when events are out of order, sorts newest first", () => {
    const sorted = sortAndCapAdminPulseEvents(
      [
        eventAt("2026-01-01T10:00:00.000Z", "old"),
        eventAt("2026-01-01T12:00:00.000Z", "newest"),
        eventAt("2026-01-01T11:00:00.000Z", "middle"),
      ],
      10,
    );

    expect(sorted.map((row) => row.id)).toEqual(["newest", "middle", "old"]);
  });
});
