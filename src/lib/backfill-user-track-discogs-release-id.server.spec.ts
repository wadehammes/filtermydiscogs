import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { userTrackPrismaFactory } from "src/tests/factories/UserTrackPrisma.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let backfillDiscogsReleaseIdsForPlaylistTracks: typeof import("src/lib/backfill-user-track-discogs-release-id.server")["backfillDiscogsReleaseIdsForPlaylistTracks"];
let mockUserTracksUpdate: jest.MockedFunction<
  DbModule["orm"]["UserTracks"]["updateFirst"]
>;
let mockTransaction: jest.MockedFunction<DbModule["db"]["transaction"]>;

const USER_ID = 42;

describe("backfillDiscogsReleaseIdsForPlaylistTracks", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    const [backfillModule, db] = await Promise.all([
      import("src/lib/backfill-user-track-discogs-release-id.server"),
      import("src/lib/db"),
    ]);
    backfillDiscogsReleaseIdsForPlaylistTracks =
      backfillModule.backfillDiscogsReleaseIdsForPlaylistTracks;
    mockUserTracksUpdate = jest.mocked(db.orm.UserTracks.updateFirst);
    mockTransaction = jest.mocked(db.db.transaction);
    mockUserTracksUpdate.mockResolvedValue(userTrackPrismaFactory.build());
  });

  it("persists discogs_release_id from the owner crate snapshot when the track row is missing it", async () => {
    const discogsId = 249504;
    const track = playlistTrackRowFactory.opening({
      discogs_release_id: null,
      instance_id: "instance-9001",
    });
    const snapshot = releaseFactory.build({
      instance_id: "instance-9001",
      basic_information: {
        ...releaseFactory.build().basic_information,
        id: discogsId,
      },
    });

    const patched = await backfillDiscogsReleaseIdsForPlaylistTracks({
      userId: USER_ID,
      tracks: [track],
      crateSnapshotsByInstanceId: new Map([["instance-9001", snapshot]]),
    });

    expect(patched[0]?.discogs_release_id).toBe(discogsId);
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockUserTracksUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        discogsReleaseId: discogsId,
      }),
    );
  });

  it("skips tracks that already store discogs_release_id", async () => {
    const track = playlistTrackRowFactory.opening({
      discogs_release_id: 249504,
    });

    await backfillDiscogsReleaseIdsForPlaylistTracks({
      userId: USER_ID,
      tracks: [track],
      crateSnapshotsByInstanceId: new Map(),
    });

    expect(mockTransaction).not.toHaveBeenCalled();
  });
});
