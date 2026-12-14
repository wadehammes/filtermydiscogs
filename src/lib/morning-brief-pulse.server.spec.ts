import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let mockQueryRawRows: jest.MockedFunction<DbModule["queryRawRows"]>;
let fetchMorningBriefPulse: typeof import("src/lib/morning-brief-pulse.server")["fetchMorningBriefPulse"];

beforeEach(async () => {
  jest.clearAllMocks();
  const db = await import("src/lib/db");
  mockQueryRawRows = jest.mocked(db.queryRawRows);
  ({ fetchMorningBriefPulse } = await import(
    "src/lib/morning-brief-pulse.server"
  ));
});

describe("fetchMorningBriefPulse", () => {
  it("when the aggregate row returns, maps activity fields and window metadata", async () => {
    mockQueryRawRows.mockResolvedValue([
      {
        new_users: 1,
        new_crates: 2,
        new_releases: 10,
        new_public_crates: 0,
        new_set_markers: 1,
        new_packed_releases: 2,
        new_playlists: 3,
        new_user_tracks: 4,
        active_playback_users: 5,
        tracks_with_recent_play_24h: 6,
        tracks_with_recent_listen_24h: 7,
      },
    ]);

    const result = await fetchMorningBriefPulse();

    expect(result.windowHours).toBe(24);
    expect(result.activity).toEqual({
      newUsers: 1,
      newCrates: 2,
      newReleases: 10,
      newPublicCrates: 0,
      newSetMarkers: 1,
      newPackedReleases: 2,
      newPlaylists: 3,
      newUserTracks: 4,
      activePlaybackUsers: 5,
      tracksWithRecentPlay24h: 6,
      tracksWithRecentListen24h: 7,
    });
    expect(result.asOf).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(result.etDateLabel.length).toBeGreaterThan(0);
  });

  it("when query returns no row, throws", async () => {
    mockQueryRawRows.mockResolvedValue([]);

    await expect(fetchMorningBriefPulse()).rejects.toThrow(
      "Failed to load morning brief pulse stats",
    );
  });
});
