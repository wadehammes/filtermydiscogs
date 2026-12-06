import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  toPublicPlaylistReleaseSnapshot,
  validateReleaseDataForStorage,
} from "src/lib/release-data-validation";
import { crateReleaseFactory } from "src/tests/factories/CrateRelease.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { ormSelectRow } from "src/tests/helpers/ormSelectRow";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/playlist-release-snapshot.server", () => ({
  persistPlaylistReleaseSnapshots: jest.fn(),
}));

type DbModule = typeof import("src/lib/db");

const USER_ID = 42;
const PLAYLIST_ID = "playlist-1";
const INSTANCE_ID = "9001";

let ensurePlaylistReleaseSnapshotOnTrackAdd: typeof import("src/lib/ensure-playlist-release-snapshot-on-add.server")["ensurePlaylistReleaseSnapshotOnTrackAdd"];
let persistPlaylistReleaseSnapshots: jest.MockedFunction<
  typeof import("src/lib/playlist-release-snapshot.server")["persistPlaylistReleaseSnapshots"]
>;
let mockCrateReleasesFirst: jest.MockedFunction<
  DbModule["orm"]["CrateReleases"]["first"]
>;

describe("ensurePlaylistReleaseSnapshotOnTrackAdd", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    const [ensureModule, snapshotModule, db] = await Promise.all([
      import("src/lib/ensure-playlist-release-snapshot-on-add.server"),
      import("src/lib/playlist-release-snapshot.server"),
      import("src/lib/db"),
    ]);
    ensurePlaylistReleaseSnapshotOnTrackAdd =
      ensureModule.ensurePlaylistReleaseSnapshotOnTrackAdd;
    persistPlaylistReleaseSnapshots = jest.mocked(
      snapshotModule.persistPlaylistReleaseSnapshots,
    );
    mockCrateReleasesFirst = jest.mocked(db.orm.CrateReleases.first);
    persistPlaylistReleaseSnapshots.mockResolvedValue(undefined);
    mockCrateReleasesFirst.mockResolvedValue(null);
  });

  it("persists a validated release snapshot from the request body", async () => {
    const release = releaseFactory.build({
      instance_id: INSTANCE_ID,
      basic_information: {
        ...releaseFactory.build().basic_information,
        thumb: "https://i.discogs.com/thumb.jpg",
      },
    });

    await ensurePlaylistReleaseSnapshotOnTrackAdd({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
      instanceId: INSTANCE_ID,
      releaseFromRequest: release,
    });

    const validated = validateReleaseDataForStorage(release);
    if (!("release" in validated)) {
      throw new Error("expected valid release fixture");
    }

    expect(persistPlaylistReleaseSnapshots).toHaveBeenCalledWith({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
      releases: [toPublicPlaylistReleaseSnapshot(validated.release)],
    });
    expect(mockCrateReleasesFirst).not.toHaveBeenCalled();
  });

  it("falls back to the owner crate row when the request omits release data", async () => {
    const release = releaseFactory.build({
      instance_id: INSTANCE_ID,
      basic_information: {
        ...releaseFactory.build().basic_information,
        thumb: "https://i.discogs.com/thumb.jpg",
      },
    });
    mockCrateReleasesFirst.mockResolvedValue(
      ormSelectRow<Awaited<ReturnType<typeof mockCrateReleasesFirst>>>(
        crateReleaseFactory.releaseDataFirstRow(release),
      ),
    );

    await ensurePlaylistReleaseSnapshotOnTrackAdd({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
      instanceId: INSTANCE_ID,
      releaseFromRequest: undefined,
    });

    expect(mockCrateReleasesFirst).toHaveBeenCalled();
    const validated = validateReleaseDataForStorage(release);
    if (!("release" in validated)) {
      throw new Error("expected valid release fixture");
    }
    expect(persistPlaylistReleaseSnapshots).toHaveBeenCalledWith({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
      releases: [toPublicPlaylistReleaseSnapshot(validated.release)],
    });
  });

  it("skips persistence when neither request nor crate data validates", async () => {
    mockCrateReleasesFirst.mockResolvedValue(
      ormSelectRow<Awaited<ReturnType<typeof mockCrateReleasesFirst>>>(
        crateReleaseFactory.invalidReleaseDataFirstRow(),
      ),
    );

    await ensurePlaylistReleaseSnapshotOnTrackAdd({
      userId: USER_ID,
      playlistId: PLAYLIST_ID,
      instanceId: INSTANCE_ID,
      releaseFromRequest: undefined,
    });

    expect(persistPlaylistReleaseSnapshots).not.toHaveBeenCalled();
  });
});
