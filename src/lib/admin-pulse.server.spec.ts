import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { ormTimestamp } from "src/lib/db";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let mockCountRows: jest.MockedFunction<DbModule["countRows"]>;
let mockUsersAll: jest.MockedFunction<DbModule["orm"]["Users"]["all"]>;
let mockCratesAll: jest.MockedFunction<DbModule["orm"]["Crates"]["all"]>;
let mockPlaylistsAll: jest.MockedFunction<DbModule["orm"]["Playlists"]["all"]>;
let mockUserTracksAll: jest.MockedFunction<
  DbModule["orm"]["UserTracks"]["all"]
>;
let mockUserTracksAggregate: jest.MockedFunction<
  DbModule["orm"]["UserTracks"]["aggregate"]
>;

let getAdminPulse: typeof import("src/lib/admin-pulse.server")["getAdminPulse"];

beforeEach(async () => {
  jest.clearAllMocks();
  const db = await import("src/lib/db");
  mockCountRows = jest.mocked(db.countRows);
  mockUsersAll = jest.mocked(db.orm.Users.all);
  mockCratesAll = jest.mocked(db.orm.Crates.all);
  mockPlaylistsAll = jest.mocked(db.orm.Playlists.all);
  mockUserTracksAll = jest.mocked(db.orm.UserTracks.all);
  mockUserTracksAggregate = jest.mocked(db.orm.UserTracks.aggregate);

  ({ getAdminPulse } = await import("src/lib/admin-pulse.server"));
});

describe("getAdminPulse", () => {
  it("when queries return rows, maps windows and merges feed events newest first", async () => {
    mockCountRows
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(3);
    mockUserTracksAggregate.mockResolvedValue([
      { count: 1 },
      { count: 1 },
    ] as unknown as Awaited<ReturnType<typeof mockUserTracksAggregate>>);
    mockUsersAll
      .mockResolvedValueOnce([
        {
          discogsUserId: 5,
          username: "new-user",
          createdAt: ormTimestamp(new Date("2026-06-15T10:00:00.000Z")),
        },
      ] as Awaited<ReturnType<typeof mockUsersAll>>)
      .mockResolvedValueOnce([
        {
          discogsUserId: 6,
          username: "returning",
          lastSeenAt: ormTimestamp(new Date("2026-06-15T11:00:00.000Z")),
        },
      ] as Awaited<ReturnType<typeof mockUsersAll>>)
      .mockResolvedValueOnce([
        {
          discogsUserId: 10,
          username: "listener",
        },
      ] as Awaited<ReturnType<typeof mockUsersAll>>);
    mockCratesAll.mockResolvedValue([
      {
        userId: 7,
        username: "crater",
        name: "Gigs",
        createdAt: ormTimestamp(new Date("2026-06-15T09:30:00.000Z")),
      },
    ] as Awaited<ReturnType<typeof mockCratesAll>>);
    mockPlaylistsAll.mockResolvedValue(
      [] as Awaited<ReturnType<typeof mockPlaylistsAll>>,
    );
    mockUserTracksAll.mockResolvedValue([
      {
        userId: 10,
        trackTitle: "Track A",
        artist: "Artist A",
        lastPlayedAt: ormTimestamp(new Date("2026-06-15T11:30:00.000Z")),
        lastListenedAt: ormTimestamp(new Date("2026-06-15T12:00:00.000Z")),
      },
    ] as Awaited<ReturnType<typeof mockUserTracksAll>>);

    const pulse = await getAdminPulse();

    expect(pulse.windows).toEqual({
      onlineNow: 2,
      openedToday: 4,
      signupsToday: 1,
      newCratesToday: 3,
      playbackUsersLastHour: 2,
    });
    expect(pulse.events[0]?.kind).toBe("playback");
    expect(pulse.events[0]?.occurredAt).toBe("2026-06-15T12:00:00.000Z");
    expect(pulse.events[0]?.username).toBe("listener");
    expect(pulse.events.map((event) => event.kind)).toEqual([
      "playback",
      "opened_app",
      "signup",
      "new_crate",
    ]);
    expect(pulse.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("when playlists and whitespace-only playback metadata are returned, maps playlist events and omits blank playback detail", async () => {
    mockCountRows.mockResolvedValue(0);
    mockUserTracksAggregate.mockResolvedValue(
      [] as unknown as Awaited<ReturnType<typeof mockUserTracksAggregate>>,
    );
    mockUsersAll
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    mockCratesAll.mockResolvedValue([]);
    mockPlaylistsAll.mockResolvedValue([
      {
        userId: 8,
        username: "curator",
        name: "Friday mix",
        createdAt: ormTimestamp(new Date("2026-06-15T13:00:00.000Z")),
      },
    ] as Awaited<ReturnType<typeof mockPlaylistsAll>>);
    mockUserTracksAll.mockResolvedValue([
      {
        userId: 9,
        trackTitle: "   ",
        artist: null,
        lastPlayedAt: ormTimestamp(new Date("2026-06-15T12:30:00.000Z")),
        lastListenedAt: null,
      },
    ] as Awaited<ReturnType<typeof mockUserTracksAll>>);

    const pulse = await getAdminPulse();

    const playlistEvent = pulse.events.find(
      (event) => event.kind === "new_playlist",
    );
    expect(playlistEvent).toMatchObject({
      username: "curator",
      detail: "Friday mix",
    });

    const playbackEvent = pulse.events.find(
      (event) => event.kind === "playback",
    );
    expect(playbackEvent).toMatchObject({
      username: "9",
      userId: 9,
    });
    expect(playbackEvent).not.toHaveProperty("detail");
  });
});
