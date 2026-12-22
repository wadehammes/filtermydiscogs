import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { ormTimestamp } from "src/lib/db";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import { playlistListRowFactory } from "src/tests/factories/PlaylistListRow.factory";
import {
  playlistDetailFindUniqueRowFactory,
  playlistIdRowFactory,
  playlistTrackKeyOnlyRowFactory,
  playlistTrackMaxSortOrderAggregateFactory,
  playlistTrackPlaylistIdRowFactory,
} from "src/tests/factories/PlaylistQueryPrisma.factory";
import { playlistSummaryFactory } from "src/tests/factories/PlaylistSummary.factory";
import {
  playlistDetailTrackJoinRowFactory,
  playlistTrackCreateResultRowFactory,
} from "src/tests/factories/PlaylistTrackPrisma.factory";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { trackMetadataBodyFactory } from "src/tests/factories/TrackMetadataBody.factory";
import { ormSelectRow } from "src/tests/helpers/ormSelectRow";
import { PrismaClientKnownRequestError } from "src/tests/helpers/prismaKnownRequestError";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/user-track.server", () => ({
  ensureUserTrackMetadata: jest.fn(),
}));

jest.mock("src/lib/ensure-playlist-release-snapshot-on-add.server", () => ({
  ensurePlaylistReleaseSnapshotOnTrackAdd: jest.fn(),
}));

type DbModule = typeof import("src/lib/db");

let listPlaylistsForUser: typeof import("src/lib/playlist.server")["listPlaylistsForUser"];
let createPlaylist: typeof import("src/lib/playlist.server")["createPlaylist"];
let getPlaylistDetail: typeof import("src/lib/playlist.server")["getPlaylistDetail"];
let updatePlaylistFields: typeof import("src/lib/playlist.server")["updatePlaylistFields"];
let deletePlaylist: typeof import("src/lib/playlist.server")["deletePlaylist"];
let addTrackToPlaylist: typeof import("src/lib/playlist.server")["addTrackToPlaylist"];
let removeTrackFromPlaylist: typeof import("src/lib/playlist.server")["removeTrackFromPlaylist"];
let reorderPlaylistTracks: typeof import("src/lib/playlist.server")["reorderPlaylistTracks"];
let mockPlaylistsFirst: jest.MockedFunction<
  DbModule["orm"]["Playlists"]["first"]
>;
let mockPlaylistsAll: jest.MockedFunction<DbModule["orm"]["Playlists"]["all"]>;
let mockPlaylistsCreate: jest.MockedFunction<
  DbModule["orm"]["Playlists"]["create"]
>;
let mockPlaylistsUpdate: jest.MockedFunction<
  DbModule["orm"]["Playlists"]["updateFirst"]
>;
let mockPlaylistsUpdateAndCount: jest.MockedFunction<
  DbModule["orm"]["Playlists"]["updateAndCount"]
>;
let mockPlaylistsDeleteAndCount: jest.MockedFunction<
  DbModule["orm"]["Playlists"]["deleteAndCount"]
>;
let mockPlaylistTracksFirst: jest.MockedFunction<
  DbModule["orm"]["PlaylistTracks"]["first"]
>;
let mockPlaylistTracksAll: jest.MockedFunction<
  DbModule["orm"]["PlaylistTracks"]["all"]
>;
let mockPlaylistTracksCreate: jest.MockedFunction<
  DbModule["orm"]["PlaylistTracks"]["create"]
>;
let mockPlaylistTracksDeleteAndCount: jest.MockedFunction<
  DbModule["orm"]["PlaylistTracks"]["deleteAndCount"]
>;
let mockPlaylistTracksUpdate: jest.MockedFunction<
  DbModule["orm"]["PlaylistTracks"]["updateFirst"]
>;
let mockPlaylistTracksAggregate: jest.MockedFunction<
  DbModule["orm"]["PlaylistTracks"]["aggregate"]
>;
let mockTransaction: jest.MockedFunction<DbModule["db"]["transaction"]>;
let mockEnsureUserTrackMetadata: jest.MockedFunction<
  typeof import("src/lib/user-track.server")["ensureUserTrackMetadata"]
>;
let mockEnsurePlaylistReleaseSnapshotOnTrackAdd: jest.MockedFunction<
  typeof import("src/lib/ensure-playlist-release-snapshot-on-add.server")["ensurePlaylistReleaseSnapshotOnTrackAdd"]
>;
let mockUserTracksFirst: jest.MockedFunction<
  typeof import("src/lib/db")["orm"]["UserTracks"]["first"]
>;

const USER_ID = 3;
const PLAYLIST_ID = "playlist-uuid";

beforeEach(async () => {
  jest.clearAllMocks();

  const [playlistModule, userTrackModule] = await Promise.all([
    import("src/lib/playlist.server"),
    import("src/lib/user-track.server"),
  ]);

  const db = await import("src/lib/db");

  listPlaylistsForUser = playlistModule.listPlaylistsForUser;
  createPlaylist = playlistModule.createPlaylist;
  getPlaylistDetail = playlistModule.getPlaylistDetail;
  updatePlaylistFields = playlistModule.updatePlaylistFields;
  deletePlaylist = playlistModule.deletePlaylist;
  addTrackToPlaylist = playlistModule.addTrackToPlaylist;
  removeTrackFromPlaylist = playlistModule.removeTrackFromPlaylist;
  reorderPlaylistTracks = playlistModule.reorderPlaylistTracks;

  mockPlaylistsFirst = jest.mocked(db.orm.Playlists.first);
  mockPlaylistsAll = jest.mocked(db.orm.Playlists.all);
  mockPlaylistsCreate = jest.mocked(db.orm.Playlists.create);
  mockPlaylistsUpdate = jest.mocked(db.orm.Playlists.updateFirst);
  mockPlaylistsUpdateAndCount = jest.mocked(db.orm.Playlists.updateAndCount);
  mockPlaylistsDeleteAndCount = jest.mocked(db.orm.Playlists.deleteAndCount);
  mockPlaylistTracksFirst = jest.mocked(db.orm.PlaylistTracks.first);
  mockPlaylistTracksAll = jest.mocked(db.orm.PlaylistTracks.all);
  mockPlaylistTracksCreate = jest.mocked(db.orm.PlaylistTracks.create);
  mockPlaylistTracksDeleteAndCount = jest.mocked(
    db.orm.PlaylistTracks.deleteAndCount,
  );
  mockPlaylistTracksUpdate = jest.mocked(db.orm.PlaylistTracks.updateFirst);
  mockPlaylistTracksAggregate = jest.mocked(db.orm.PlaylistTracks.aggregate);
  mockUserTracksFirst = jest.mocked(db.orm.UserTracks.first);
  mockTransaction = jest.mocked(db.db.transaction);

  mockPlaylistTracksFirst.mockResolvedValue(null);
  mockUserTracksFirst.mockResolvedValue(null);
  mockPlaylistsUpdate.mockResolvedValue(
    null as Awaited<ReturnType<typeof mockPlaylistsUpdate>>,
  );

  mockEnsureUserTrackMetadata = jest.mocked(
    userTrackModule.ensureUserTrackMetadata,
  );
  const ensureSnapshotModule = await import(
    "src/lib/ensure-playlist-release-snapshot-on-add.server"
  );
  mockEnsurePlaylistReleaseSnapshotOnTrackAdd = jest.mocked(
    ensureSnapshotModule.ensurePlaylistReleaseSnapshotOnTrackAdd,
  );
  mockEnsurePlaylistReleaseSnapshotOnTrackAdd.mockResolvedValue(undefined);
});

describe("addTrackToPlaylist", () => {
  it("upserts UserTrack metadata then appends a playlist track with next sort_order", async () => {
    const metadata = trackMetadataBodyFactory.opening();
    mockPlaylistsFirst.mockResolvedValue(
      playlistIdRowFactory.build({ id: PLAYLIST_ID }) as Awaited<
        ReturnType<typeof mockPlaylistsFirst>
      >,
    );
    mockPlaylistTracksAggregate.mockResolvedValue(
      playlistTrackMaxSortOrderAggregateFactory.build({ maxSortOrder: 10 }),
    );
    mockPlaylistTracksCreate.mockResolvedValue(
      playlistTrackCreateResultRowFactory.fromTrackMetadata(
        USER_ID,
        PLAYLIST_ID,
        metadata.track_key,
        11,
      ),
    );

    const result = await addTrackToPlaylist(USER_ID, PLAYLIST_ID, metadata);

    expect(mockEnsureUserTrackMetadata).toHaveBeenCalledWith(
      USER_ID,
      metadata,
      {
        youtubeIdUserSet: false,
      },
    );
    expect(mockPlaylistTracksCreate).toHaveBeenCalledWith({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
      trackKey: metadata.track_key,
      sortOrder: 11,
    });
    expect(result).toEqual({ created: true, sort_order: 11 });
    expect(mockEnsurePlaylistReleaseSnapshotOnTrackAdd).toHaveBeenCalledWith({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
      instanceId: metadata.instance_id,
      releaseFromRequest: undefined,
    });
  });

  it("persists a playlist release snapshot when release_snapshot is included", async () => {
    const metadata = trackMetadataBodyFactory.opening();
    const release = releaseFactory.build({
      instance_id: metadata.instance_id,
      basic_information: {
        ...releaseFactory.build().basic_information,
        thumb: "https://i.discogs.com/thumb.jpg",
        cover_image: "https://i.discogs.com/cover.jpg",
      },
    });
    mockPlaylistsFirst.mockResolvedValue(
      playlistIdRowFactory.build({ id: PLAYLIST_ID }) as Awaited<
        ReturnType<typeof mockPlaylistsFirst>
      >,
    );
    mockPlaylistTracksAggregate.mockResolvedValue(
      playlistTrackMaxSortOrderAggregateFactory.build({ maxSortOrder: 0 }),
    );
    mockPlaylistTracksCreate.mockResolvedValue(
      playlistTrackCreateResultRowFactory.fromTrackMetadata(
        USER_ID,
        PLAYLIST_ID,
        metadata.track_key,
        1,
      ),
    );

    await addTrackToPlaylist(USER_ID, PLAYLIST_ID, {
      ...metadata,
      release_snapshot: release,
    });

    expect(mockEnsurePlaylistReleaseSnapshotOnTrackAdd).toHaveBeenCalledWith({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
      instanceId: metadata.instance_id,
      releaseFromRequest: release,
    });
  });

  it("preserves youtubeIdUserSet when the UserTrack row is already user-set", async () => {
    const metadata = trackMetadataBodyFactory.opening({
      youtube_id: "dQw4w9WgXcQ",
    });
    mockUserTracksFirst.mockResolvedValueOnce({
      youtubeIdUserSet: true,
    } as Awaited<ReturnType<typeof mockUserTracksFirst>>);
    mockPlaylistsFirst.mockResolvedValue(
      playlistIdRowFactory.build({ id: PLAYLIST_ID }) as Awaited<
        ReturnType<typeof mockPlaylistsFirst>
      >,
    );
    mockPlaylistTracksAggregate.mockResolvedValue(
      playlistTrackMaxSortOrderAggregateFactory.build({ maxSortOrder: 0 }),
    );
    mockPlaylistTracksCreate.mockResolvedValue(
      playlistTrackCreateResultRowFactory.fromTrackMetadata(
        USER_ID,
        PLAYLIST_ID,
        metadata.track_key,
        1,
      ),
    );

    await addTrackToPlaylist(USER_ID, PLAYLIST_ID, metadata);

    expect(mockEnsureUserTrackMetadata).toHaveBeenCalledWith(
      USER_ID,
      metadata,
      {
        youtubeIdUserSet: true,
      },
    );
  });

  it("returns playlist_not_found when the playlist row is missing", async () => {
    const metadata = trackMetadataBodyFactory.opening();
    mockPlaylistsFirst.mockResolvedValue(null);

    const result = await addTrackToPlaylist(USER_ID, PLAYLIST_ID, metadata);

    expect(result).toEqual({ created: false, reason: "playlist_not_found" });
    expect(mockEnsureUserTrackMetadata).not.toHaveBeenCalled();
  });

  it("returns duplicate when the track is already on the playlist", async () => {
    const metadata = trackMetadataBodyFactory.opening();
    mockPlaylistsFirst.mockResolvedValue(
      playlistIdRowFactory.build({ id: PLAYLIST_ID }) as Awaited<
        ReturnType<typeof mockPlaylistsFirst>
      >,
    );
    mockPlaylistTracksFirst.mockResolvedValueOnce({
      trackKey: metadata.track_key,
    } as Awaited<ReturnType<typeof mockPlaylistTracksFirst>>);

    const result = await addTrackToPlaylist(USER_ID, PLAYLIST_ID, metadata);

    expect(result).toEqual({ created: false, reason: "duplicate" });
    expect(mockPlaylistTracksCreate).not.toHaveBeenCalled();
  });

  it("returns duplicate when create hits a unique constraint", async () => {
    const metadata = trackMetadataBodyFactory.opening();
    mockPlaylistsFirst.mockResolvedValue(
      playlistIdRowFactory.build({ id: PLAYLIST_ID }) as Awaited<
        ReturnType<typeof mockPlaylistsFirst>
      >,
    );
    mockPlaylistTracksAggregate.mockResolvedValue(
      playlistTrackMaxSortOrderAggregateFactory.build({ maxSortOrder: 0 }),
    );
    mockPlaylistTracksCreate.mockRejectedValue(
      new PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    const result = await addTrackToPlaylist(USER_ID, PLAYLIST_ID, metadata);

    expect(result).toEqual({ created: false, reason: "duplicate" });
  });
});

describe("listPlaylistsForUser", () => {
  it("returns summaries with track counts", async () => {
    const listRow = playlistListRowFactory.forListTest({
      id: PLAYLIST_ID,
    });
    mockPlaylistsAll.mockResolvedValue(
      ormSelectRow<Awaited<ReturnType<typeof mockPlaylistsAll>>>([listRow]),
    );

    const rows = await listPlaylistsForUser(USER_ID);

    expect(rows).toEqual([
      playlistSummaryFactory.build({
        id: listRow.id,
        name: listRow.name,
        private: listRow.private,
        publicViewCount: listRow.publicViewCount,
        publicPlayCount: listRow.publicPlayCount,
        trackCount: listRow.playlistTracks,
        created_at: listRow.createdAt,
        updated_at: listRow.updatedAt,
      }),
    ]);
  });

  it("returns containsTrack when listing with a trackKey", async () => {
    const trackKey = "instance-1:A1";
    const listRow = playlistListRowFactory.forListTest({ id: PLAYLIST_ID });
    mockPlaylistsAll.mockResolvedValue(
      ormSelectRow<Awaited<ReturnType<typeof mockPlaylistsAll>>>([listRow]),
    );
    mockPlaylistTracksAll.mockResolvedValue(
      ormSelectRow<Awaited<ReturnType<typeof mockPlaylistTracksAll>>>([
        playlistTrackPlaylistIdRowFactory.build({ playlistId: PLAYLIST_ID }),
      ]),
    );

    const rows = await listPlaylistsForUser(USER_ID, { trackKey });

    expect(rows).toEqual([
      playlistSummaryFactory.build({
        id: listRow.id,
        name: listRow.name,
        private: listRow.private,
        publicViewCount: listRow.publicViewCount,
        publicPlayCount: listRow.publicPlayCount,
        trackCount: listRow.playlistTracks,
        created_at: listRow.createdAt,
        updated_at: listRow.updatedAt,
        containsTrack: true,
      }),
    ]);
    expect(dbMock.orm.PlaylistTracks.where).toHaveBeenCalledWith({
      userId: USER_ID,
      trackKey,
    });
  });
});

describe("getPlaylistDetail", () => {
  it("returns null when the playlist does not exist", async () => {
    mockPlaylistsFirst.mockResolvedValue(null);

    const detail = await getPlaylistDetail(USER_ID, PLAYLIST_ID);

    expect(detail).toBeNull();
    expect(mockPlaylistTracksAll).not.toHaveBeenCalled();
  });

  it("maps playlist tracks from joined UserTrack rows", async () => {
    const trackRow = playlistTrackRowFactory.opening();
    mockPlaylistsFirst.mockResolvedValue(
      ormSelectRow<Awaited<ReturnType<typeof mockPlaylistsFirst>>>(
        playlistDetailFindUniqueRowFactory.forFirstQuery({
          id: PLAYLIST_ID,
          name: "Sunday",
          private: false,
          publicViewCount: 0,
          publicPlayCount: 0,
          createdAt: ormTimestamp(new Date("2026-10-01T00:00:00.000Z")),
          updatedAt: ormTimestamp(new Date("2026-10-02T00:00:00.000Z")),
        }),
      ),
    );
    mockPlaylistTracksAll.mockResolvedValue(
      ormSelectRow<Awaited<ReturnType<typeof mockPlaylistTracksAll>>>([
        playlistDetailTrackJoinRowFactory.fromTrackRow(trackRow),
      ]),
    );

    const detail = await getPlaylistDetail(USER_ID, PLAYLIST_ID);

    expect(detail).toEqual(
      playlistDetailFactory.withTracks([trackRow], {
        id: PLAYLIST_ID,
        name: "Sunday",
        created_at: "2026-10-01T00:00:00.000Z",
        updated_at: "2026-10-02T00:00:00.000Z",
      }),
    );
  });
});

describe("createPlaylist", () => {
  it("persists a trimmed name and maps an empty summary row", async () => {
    const listRow = playlistListRowFactory.forListTest({
      id: PLAYLIST_ID,
      name: "Sunday mix",
      playlistTracks: 0,
    });
    mockPlaylistsCreate.mockResolvedValue({
      id: listRow.id,
      userId: USER_ID,
      name: listRow.name,
      private: listRow.private,
      publicDescription: null,
      publicViewCount: listRow.publicViewCount,
      publicPlayCount: listRow.publicPlayCount,
      username: null,
      createdAt: listRow.createdAt,
      updatedAt: listRow.updatedAt,
    } as Awaited<ReturnType<typeof mockPlaylistsCreate>>);

    const summary = await createPlaylist(USER_ID, "  Sunday mix  ");

    expect(mockPlaylistsCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: USER_ID,
        name: "Sunday mix",
      }),
    );
    expect(summary).toEqual(
      playlistSummaryFactory.build({
        id: listRow.id,
        name: listRow.name,
        private: listRow.private,
        publicViewCount: listRow.publicViewCount,
        publicPlayCount: listRow.publicPlayCount,
        trackCount: 0,
        created_at: listRow.createdAt,
        updated_at: listRow.updatedAt,
      }),
    );
  });
});

describe("updatePlaylistFields", () => {
  it("returns true without writing when no fields are provided", async () => {
    const updated = await updatePlaylistFields(USER_ID, PLAYLIST_ID, {});

    expect(updated).toBe(true);
    expect(mockPlaylistsUpdateAndCount).not.toHaveBeenCalled();
  });

  it("updates trimmed fields and reports whether a row matched", async () => {
    mockPlaylistsUpdateAndCount.mockResolvedValue(1);

    const updated = await updatePlaylistFields(USER_ID, PLAYLIST_ID, {
      name: "  Public set  ",
      private: false,
      username: "  dj-crate  ",
      publicDescription: "  Warm-up vinyl  ",
    });

    expect(updated).toBe(true);
    expect(mockPlaylistsUpdateAndCount).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Public set",
        private: false,
        username: "dj-crate",
        publicDescription: "Warm-up vinyl",
        updatedAt: expect.any(String),
      }),
    );
  });
});

describe("deletePlaylist", () => {
  it("returns true when a playlist row is removed", async () => {
    mockPlaylistsDeleteAndCount.mockResolvedValue(1);

    const deleted = await deletePlaylist(USER_ID, PLAYLIST_ID);

    expect(deleted).toBe(true);
  });

  it("returns false when no playlist row matched", async () => {
    mockPlaylistsDeleteAndCount.mockResolvedValue(0);

    const deleted = await deletePlaylist(USER_ID, PLAYLIST_ID);

    expect(deleted).toBe(false);
  });
});

describe("removeTrackFromPlaylist", () => {
  it("returns false when the track was not on the playlist", async () => {
    mockPlaylistTracksDeleteAndCount.mockResolvedValue(0);

    const removed = await removeTrackFromPlaylist(
      USER_ID,
      PLAYLIST_ID,
      "9001:A1",
    );

    expect(removed).toBe(false);
    expect(mockPlaylistsUpdate).not.toHaveBeenCalled();
  });

  it("bumps playlist updated_at when a track is removed", async () => {
    mockPlaylistTracksDeleteAndCount.mockResolvedValue(1);

    const removed = await removeTrackFromPlaylist(
      USER_ID,
      PLAYLIST_ID,
      "9001:A1",
    );

    expect(removed).toBe(true);
    expect(mockPlaylistsUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ updatedAt: expect.any(String) }),
    );
  });
});

describe("reorderPlaylistTracks", () => {
  it("rejects duplicate track keys in the request body", async () => {
    mockPlaylistsFirst.mockResolvedValue(
      playlistIdRowFactory.build({ id: PLAYLIST_ID }) as Awaited<
        ReturnType<typeof mockPlaylistsFirst>
      >,
    );
    mockPlaylistTracksAll.mockResolvedValue(
      ormSelectRow<Awaited<ReturnType<typeof mockPlaylistTracksAll>>>([
        playlistTrackKeyOnlyRowFactory.build({ trackKey: "9001:A1" }),
        playlistTrackKeyOnlyRowFactory.build({ trackKey: "9001:A2" }),
      ]),
    );

    const reordered = await reorderPlaylistTracks(USER_ID, PLAYLIST_ID, [
      "9001:A1",
      "9001:A1",
    ]);

    expect(reordered).toBe(false);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("persists sort_order in a transaction when keys match the playlist", async () => {
    mockPlaylistsFirst.mockResolvedValue(
      playlistIdRowFactory.build({ id: PLAYLIST_ID }) as Awaited<
        ReturnType<typeof mockPlaylistsFirst>
      >,
    );
    mockPlaylistTracksAll.mockResolvedValue(
      ormSelectRow<Awaited<ReturnType<typeof mockPlaylistTracksAll>>>([
        playlistTrackKeyOnlyRowFactory.build({ trackKey: "9001:A2" }),
        playlistTrackKeyOnlyRowFactory.build({ trackKey: "9001:A1" }),
      ]),
    );
    mockTransaction.mockImplementation(async (callback) =>
      callback({ orm: { public: dbMock.orm } } as never),
    );

    const reordered = await reorderPlaylistTracks(USER_ID, PLAYLIST_ID, [
      "9001:A2",
      "9001:A1",
    ]);

    expect(reordered).toBe(true);
    expect(mockTransaction).toHaveBeenCalled();
    expect(mockPlaylistTracksUpdate).toHaveBeenCalledTimes(2);
    expect(mockPlaylistsUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ updatedAt: expect.any(String) }),
    );
  });
});
