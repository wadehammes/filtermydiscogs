import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { userPreferencesFactory } from "src/tests/factories/UserPreferences.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";
import { defaultPersistedFilters } from "src/utils/filtersStorage";
import { toPrismaJsonValue } from "src/utils/toPrismaJsonValue";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

const mockFetchCrateReleaseCountsByCrateId = jest.fn(
  async (_input: { userId: number; crateIds: string[] }) => new Map(),
);

jest.mock("src/lib/crate-release-counts.server", () => ({
  fetchCrateReleaseCountsByCrateId: mockFetchCrateReleaseCountsByCrateId,
}));

type DbModule = typeof import("src/lib/db");

let mockQueryRawRows: jest.MockedFunction<DbModule["queryRawRows"]>;
let mockCountRows: jest.MockedFunction<DbModule["countRows"]>;
let getAdminUserLookup: typeof import("src/lib/admin-user-lookup.server")["getAdminUserLookup"];

const setupAggregatesAndLists = () => {
  dbMock.orm.Crates.aggregate.mockResolvedValue({
    updatedAt: new Date("2026-01-05T12:00:00.000Z"),
  });
  dbMock.orm.CrateReleases.aggregate.mockResolvedValue({
    addedAt: new Date("2026-01-04T12:00:00.000Z"),
  });
  dbMock.orm.Playlists.aggregate.mockResolvedValue({
    updatedAt: new Date("2026-01-03T12:00:00.000Z"),
  });
  dbMock.orm.Crates.all.mockResolvedValue([
    {
      id: "crate-a",
      name: "Techno",
      notes: "  notes  ",
      private: false,
      packedEnabled: true,
      crateSetMarkers: 2,
      createdAt: new Date("2025-06-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    },
  ]);
  dbMock.orm.Playlists.all.mockResolvedValue([
    {
      id: "playlist-a",
      name: "Morning",
      private: true,
      publicViewCount: 3,
      publicPlayCount: 1,
      playlistTracks: 8,
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    },
  ]);
  mockFetchCrateReleaseCountsByCrateId.mockResolvedValue(
    new Map([["crate-a", 12]]),
  );
};

const mockCountSequence = (values: number[]) => {
  let call = 0;
  mockCountRows.mockImplementation(async () => {
    const value = values[call] ?? 0;
    call += 1;
    return value;
  });
};

const mockUserAndPlaybackRows = ({
  preferences,
  email = " fan@example.com ",
  marketingEmailsOptIn = true,
  welcomeEmailSent = false,
  playbackRows,
}: {
  preferences: ReturnType<typeof userPreferencesFactory.build>;
  email?: string | null;
  marketingEmailsOptIn?: boolean;
  welcomeEmailSent?: boolean;
  playbackRows?: Array<{
    track_rows: number;
    total_plays: number;
    total_listens: number;
    tracks_with_overrides: number;
    last_played_at: string | null;
    last_listened_at: string | null;
  }>;
}) => {
  let queryCall = 0;
  mockQueryRawRows.mockImplementation((async () => {
    if (queryCall === 0) {
      queryCall += 1;
      return [
        {
          discogs_user_id: 42,
          username: "fan42",
          preferences: toPrismaJsonValue(preferences),
          login_count: 9,
          last_seen_at: "2026-01-01T10:00:00.000Z",
          created_at: "2025-01-01T00:00:00.000Z",
          updated_at: "2025-12-01T00:00:00.000Z",
          email,
          marketing_emails_opt_in: marketingEmailsOptIn,
          welcome_email_sent: welcomeEmailSent,
        },
      ];
    }

    return (
      playbackRows ?? [
        {
          track_rows: 5,
          total_plays: 20,
          total_listens: 7,
          tracks_with_overrides: 1,
          last_played_at: "2026-01-02T08:00:00.000Z",
          last_listened_at: null,
        },
      ]
    );
  }) as DbModule["queryRawRows"]);
};

beforeEach(async () => {
  jest.clearAllMocks();
  const db = await import("src/lib/db");
  mockQueryRawRows = jest.mocked(db.queryRawRows);
  mockCountRows = jest.mocked(db.countRows);
  setupAggregatesAndLists();
  ({ getAdminUserLookup } = await import("src/lib/admin-user-lookup.server"));
});

describe("getAdminUserLookup", () => {
  it("when username is blank, returns null without querying", async () => {
    const result = await getAdminUserLookup("   ");

    expect(result).toBeNull();
    expect(mockQueryRawRows).not.toHaveBeenCalled();
  });

  it("when no user row matches, returns null", async () => {
    mockQueryRawRows.mockResolvedValueOnce([]);

    const result = await getAdminUserLookup("nobody");

    expect(result).toBeNull();
  });

  it("when a user row matches, maps contact, preferences, totals, activity, playback, crates, and playlists", async () => {
    const savedViewFilters = defaultPersistedFilters;
    const preferences = userPreferencesFactory.build({
      analyticsConsent: true,
      filterViews: [
        {
          id: "view-a",
          name: "Techno",
          filters: savedViewFilters,
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "view-b",
          name: "Jazz",
          filters: savedViewFilters,
          updatedAt: "2026-01-02T00:00:00.000Z",
        },
      ],
    });
    mockUserAndPlaybackRows({ preferences });
    mockCountSequence([3, 1, 2, 1, 40, 10, 4, 5, 11, 2, 30, 3, 1]);

    await expect(getAdminUserLookup("fan42")).resolves.toEqual({
      user: {
        discogsUserId: 42,
        username: "fan42",
        createdAt: "2025-01-01T00:00:00.000Z",
        updatedAt: "2025-12-01T00:00:00.000Z",
        lastSeenAt: "2026-01-01T10:00:00.000Z",
        loginCount: 9,
      },
      contact: {
        email: "fan@example.com",
        marketingEmailsOptIn: true,
        welcomeEmailSent: false,
      },
      preferences: {
        theme: preferences.theme,
        defaultView: preferences.view.currentView,
        defaultCollectionSidePanel: preferences.defaultCollectionSidePanel,
        persistFilters: preferences.persistFilters,
        autoPlayOnQueueAdd: preferences.autoPlayOnQueueAdd,
        extendQueueWithSimilarReleases:
          preferences.extendQueueWithSimilarReleases,
        analyticsConsent: "enabled",
        savedViewsCount: 2,
      },
      totals: {
        crates: 3,
        releases: 40,
        publicCrates: 1,
        packedEnabledCrates: 2,
        cratesWithNotes: 1,
        setMarkers: 4,
        packedReleases: 10,
        playlists: 2,
        playlistTracks: 30,
      },
      activity: {
        lastCrateUpdateAt: "2026-01-05T12:00:00.000Z",
        lastReleaseAddedAt: "2026-01-04T12:00:00.000Z",
        lastPlaylistUpdateAt: "2026-01-03T12:00:00.000Z",
        releasesAddedLast7Days: 5,
        releasesAddedLast30Days: 11,
      },
      playback: {
        trackRows: 5,
        totalPlays: 20,
        totalListens: 7,
        tracksWithOverrides: 3,
        lastPlayedAt: "2026-01-02T08:00:00.000Z",
        lastListenedAt: null,
      },
      crates: [
        {
          id: "crate-a",
          name: "Techno",
          releaseCount: 12,
          markerCount: 2,
          private: false,
          packedEnabled: true,
          hasNotes: true,
          createdAt: "2025-06-01T00:00:00.000Z",
          updatedAt: "2026-01-02T00:00:00.000Z",
        },
      ],
      playlists: [
        {
          id: "playlist-a",
          name: "Morning",
          trackCount: 8,
          private: true,
          publicViewCount: 3,
          publicPlayCount: 1,
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    });

    expect(mockFetchCrateReleaseCountsByCrateId).toHaveBeenCalledWith({
      userId: 42,
      crateIds: ["crate-a"],
    });
  });

  it("when analyticsConsent is false or unset, maps disabled and unset preference labels", async () => {
    mockUserAndPlaybackRows({
      preferences: userPreferencesFactory.build({
        analyticsConsent: false,
      }),
    });
    mockCountSequence([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

    const disabled = await getAdminUserLookup("fan42");
    expect(disabled?.preferences.analyticsConsent).toBe("disabled");

    jest.clearAllMocks();
    setupAggregatesAndLists();
    const unsetPreferences = userPreferencesFactory.build();
    Reflect.deleteProperty(unsetPreferences, "analyticsConsent");
    mockUserAndPlaybackRows({
      preferences: unsetPreferences,
    });
    mockCountSequence([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

    const unset = await getAdminUserLookup("fan42");
    expect(unset?.preferences.analyticsConsent).toBe("unset");
  });

  it("when contact email is blank after trim, returns null email", async () => {
    mockUserAndPlaybackRows({
      preferences: userPreferencesFactory.build(),
      email: "   ",
    });
    mockCountSequence([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

    await expect(getAdminUserLookup("fan42")).resolves.toMatchObject({
      contact: {
        email: null,
      },
    });
  });

  it("when playback aggregates query returns no rows, uses zeroed playback defaults", async () => {
    mockUserAndPlaybackRows({
      preferences: userPreferencesFactory.build(),
      playbackRows: [],
    });
    mockCountSequence([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

    await expect(getAdminUserLookup("fan42")).resolves.toMatchObject({
      playback: {
        trackRows: 0,
        totalPlays: 0,
        totalListens: 0,
        tracksWithOverrides: 0,
        lastPlayedAt: null,
        lastListenedAt: null,
      },
    });
  });
});
