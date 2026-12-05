import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  playlistReleaseSnapshotFindManyRowFactory,
  playlistReleaseSnapshotUpsertResultFactory,
} from "src/tests/factories/PlaylistReleaseSnapshotPrisma.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let loadPlaylistReleaseSnapshots: typeof import("src/lib/playlist-release-snapshot.server")["loadPlaylistReleaseSnapshots"];
let persistPlaylistReleaseSnapshots: typeof import("src/lib/playlist-release-snapshot.server")["persistPlaylistReleaseSnapshots"];
let mockSnapshotsAll: jest.MockedFunction<
  DbModule["orm"]["PlaylistReleaseSnapshots"]["all"]
>;
let mockSnapshotsUpsert: jest.MockedFunction<
  DbModule["orm"]["PlaylistReleaseSnapshots"]["upsert"]
>;
let mockTransaction: jest.MockedFunction<DbModule["db"]["transaction"]>;

const USER_ID = 42;
const PLAYLIST_ID = "playlist-uuid";
const INSTANCE_ID = "instance-1";

describe("playlist-release-snapshot.server", () => {
  beforeEach(async () => {
    jest.clearAllMocks();

    const [snapshotModule, db] = await Promise.all([
      import("src/lib/playlist-release-snapshot.server"),
      import("src/lib/db"),
    ]);

    loadPlaylistReleaseSnapshots = snapshotModule.loadPlaylistReleaseSnapshots;
    persistPlaylistReleaseSnapshots =
      snapshotModule.persistPlaylistReleaseSnapshots;
    mockSnapshotsAll = jest.mocked(db.orm.PlaylistReleaseSnapshots.all);
    mockSnapshotsUpsert = jest.mocked(db.orm.PlaylistReleaseSnapshots.upsert);
    mockTransaction = jest.mocked(db.db.transaction);
  });

  it("loads validated snapshots keyed by instance id", async () => {
    const release = releaseFactory.withDisplayDefaults({
      instance_id: INSTANCE_ID,
    });

    mockSnapshotsAll.mockResolvedValue([
      playlistReleaseSnapshotFindManyRowFactory.fromDiscogsRelease(release),
    ] as Awaited<ReturnType<typeof mockSnapshotsAll>>);

    const snapshots = await loadPlaylistReleaseSnapshots({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
      instanceIds: [INSTANCE_ID],
    });

    expect(snapshots.get(INSTANCE_ID)?.instance_id).toBe(INSTANCE_ID);
    expect(dbMock.orm.PlaylistReleaseSnapshots.where).toHaveBeenCalledWith({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
    });
  });

  it("upserts one row per instance for public playlist hydration", async () => {
    const release = releaseFactory.withDisplayDefaults({
      instance_id: INSTANCE_ID,
    });

    mockSnapshotsUpsert.mockResolvedValue(
      playlistReleaseSnapshotUpsertResultFactory.build({
        userId: USER_ID,
        playlistId: PLAYLIST_ID,
        instanceId: INSTANCE_ID,
      }),
    );

    await persistPlaylistReleaseSnapshots({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
      releases: [release],
    });

    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockSnapshotsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          userId: USER_ID,
          playlistId: PLAYLIST_ID,
          instanceId: INSTANCE_ID,
        }),
        conflictOn: {
          userId: USER_ID,
          playlistId: PLAYLIST_ID,
          instanceId: INSTANCE_ID,
        },
      }),
    );
  });
});
