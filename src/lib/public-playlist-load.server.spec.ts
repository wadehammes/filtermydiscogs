import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { crateReleaseFactory } from "src/tests/factories/CrateRelease.factory";
import {
  playlistReleaseSnapshotFindManyRowFactory,
  playlistReleaseSnapshotUpsertResultFactory,
} from "src/tests/factories/PlaylistReleaseSnapshotPrisma.factory";
import { playlistDetailTrackJoinRowFactory } from "src/tests/factories/PlaylistTrackPrisma.factory";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { publicPlaylistRowFactory } from "src/tests/factories/PublicPlaylistRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { prismaUserFactory } from "src/tests/factories/User.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/public-playlist-query.server", () => ({
  findPublicPlaylistById: jest.fn(),
}));

jest.mock("src/lib/public-playlist-discogs.server", () => ({
  buildPublicPlaylistReleasesFromSnapshots: ({
    tracks,
    snapshotsByInstanceId,
  }: {
    tracks: { instance_id: string }[];
    snapshotsByInstanceId: Map<string, unknown>;
  }) => {
    const releases: unknown[] = [];
    const seenInstanceIds = new Set<string>();

    for (const track of tracks) {
      const instanceId = String(track.instance_id);

      if (seenInstanceIds.has(instanceId)) {
        continue;
      }

      seenInstanceIds.add(instanceId);
      const snapshot = snapshotsByInstanceId.get(instanceId);

      if (snapshot) {
        releases.push(snapshot);
      }
    }

    return releases;
  },
  hydratePublicPlaylistReleases: jest.fn(
    async ({
      crateSnapshotsByInstanceId,
    }: {
      crateSnapshotsByInstanceId: Map<string, unknown>;
    }) => [...crateSnapshotsByInstanceId.values()],
  ),
  backfillMissingDisplayArtInSnapshotMap: jest.fn(async () => []),
}));

jest.mock("src/lib/discogs-consumer-search.server", () => ({
  searchDiscogsDatabase: jest
    .fn<
      typeof import("src/lib/discogs-consumer-search.server")["searchDiscogsDatabase"]
    >()
    .mockResolvedValue(null),
}));

type DiscogsModule = typeof import("src/lib/public-playlist-discogs.server");
type QueryModule = typeof import("src/lib/public-playlist-query.server");

let loadPublicPlaylist: typeof import("src/lib/public-playlist-load.server")["loadPublicPlaylist"];
let mockFindPublicPlaylistById: jest.MockedFunction<
  QueryModule["findPublicPlaylistById"]
>;
type DbModule = typeof import("src/lib/db");

let mockPlaylistTracksAll: jest.MockedFunction<
  DbModule["orm"]["PlaylistTracks"]["all"]
>;
let mockCrateReleasesAll: jest.MockedFunction<
  DbModule["orm"]["CrateReleases"]["all"]
>;
let mockPlaylistReleaseSnapshotsAll: jest.MockedFunction<
  DbModule["orm"]["PlaylistReleaseSnapshots"]["all"]
>;
let mockPlaylistReleaseSnapshotUpsert: jest.MockedFunction<
  DbModule["orm"]["PlaylistReleaseSnapshots"]["upsert"]
>;
let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;
let mockUserTracksUpdate: jest.MockedFunction<
  DbModule["orm"]["UserTracks"]["updateFirst"]
>;
let mockHydratePublicPlaylistReleases: jest.MockedFunction<
  DiscogsModule["hydratePublicPlaylistReleases"]
>;
let mockBackfillMissingDisplayArtInSnapshotMap: jest.MockedFunction<
  DiscogsModule["backfillMissingDisplayArtInSnapshotMap"]
>;

const PLAYLIST_ID = "11111111-2222-3333-4444-555555555555";
const USER_ID = 123;

describe("loadPublicPlaylist", () => {
  beforeEach(async () => {
    jest.clearAllMocks();

    const [loadModule, queryModule, db, discogsModule] = await Promise.all([
      import("src/lib/public-playlist-load.server"),
      import("src/lib/public-playlist-query.server"),
      import("src/lib/db"),
      import("src/lib/public-playlist-discogs.server"),
    ]);

    loadPublicPlaylist = loadModule.loadPublicPlaylist;
    mockHydratePublicPlaylistReleases = jest.mocked(
      discogsModule.hydratePublicPlaylistReleases,
    );
    mockBackfillMissingDisplayArtInSnapshotMap = jest.mocked(
      discogsModule.backfillMissingDisplayArtInSnapshotMap,
    );
    mockFindPublicPlaylistById = jest.mocked(
      queryModule.findPublicPlaylistById,
    );
    mockPlaylistTracksAll = jest.mocked(db.orm.PlaylistTracks.all);
    mockCrateReleasesAll = jest.mocked(db.orm.CrateReleases.all);
    mockPlaylistReleaseSnapshotsAll = jest.mocked(
      db.orm.PlaylistReleaseSnapshots.all,
    );
    mockPlaylistReleaseSnapshotUpsert = jest.mocked(
      db.orm.PlaylistReleaseSnapshots.upsert,
    );
    mockUsersFirst = jest.mocked(db.orm.Users.first);
    mockUserTracksUpdate = jest.mocked(db.orm.UserTracks.updateFirst);
    mockPlaylistReleaseSnapshotsAll.mockResolvedValue([] as never);
    mockUsersFirst.mockResolvedValue(
      prismaUserFactory.build({ username: "crate-owner" }),
    );
    mockUserTracksUpdate.mockResolvedValue(null as never);
    mockPlaylistReleaseSnapshotUpsert.mockResolvedValue(
      playlistReleaseSnapshotUpsertResultFactory.build(),
    );
  });

  it("returns release snapshots keyed by playlist track instance ids", async () => {
    const release = releaseFactory.withDisplayDefaults({
      instance_id: "instance-9001",
      basic_information: {
        id: 249504,
        thumb: "https://i.discogs.com/test-thumb.jpg",
        cover_image: "https://i.discogs.com/test-cover.jpg",
      },
    });

    mockFindPublicPlaylistById.mockResolvedValue(
      publicPlaylistRowFactory.forSharedLoadTest({
        user_id: USER_ID,
        id: PLAYLIST_ID,
        public_view_count: 5,
        public_play_count: 2,
      }),
    );

    mockPlaylistTracksAll.mockResolvedValue([
      playlistDetailTrackJoinRowFactory.fromTrackRow(
        playlistTrackRowFactory.build({
          track_key: "instance-9001:A1",
          track_position: "A1",
          instance_id: "instance-9001",
          track_title: "Track one",
          youtube_id: null,
          discogs_release_id: null,
        }),
      ),
    ] as never);

    mockCrateReleasesAll.mockResolvedValue([
      crateReleaseFactory.releaseDataFindManyRow(release),
    ] as never);

    const payload = await loadPublicPlaylist(PLAYLIST_ID, {
      discogsHydration: "full",
    });

    expect(payload?.tracks[0]?.discogs_release_id).toBe(249504);
    expect(payload?.releases).toHaveLength(1);
    expect(payload?.releases[0]?.instance_id).toBe("instance-9001");
    expect(payload?.releases[0]?.basic_information.title).toBe("Test Album");
    expect(payload?.mosaicThumbUrls).toEqual([
      "https://i.discogs.com/test-cover.jpg",
    ]);
    expect(payload?.shareStats).toEqual({
      publicViewCount: 5,
      publicPlayCount: 2,
    });
    expect(payload?.releases[0]).not.toHaveProperty("notes");
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
    expect(mockPlaylistReleaseSnapshotUpsert).toHaveBeenCalled();
  });

  it("when playlist snapshot has no art but crate snapshot does, uses crate art and backfills playlist_release_snapshots", async () => {
    const crateRelease = releaseFactory.withDisplayDefaults({
      instance_id: "instance-9001",
      basic_information: {
        thumb: "https://i.discogs.com/crate-thumb.jpg",
        cover_image: "https://i.discogs.com/crate-cover.jpg",
      },
    });
    const emptyPlaylistSnapshot = releaseFactory.build({
      instance_id: "instance-9001",
      basic_information: {
        ...releaseFactory.build().basic_information,
        thumb: "",
        cover_image: "",
      },
    });

    mockFindPublicPlaylistById.mockResolvedValue(
      publicPlaylistRowFactory.forSharedLoadTest({
        user_id: USER_ID,
        id: PLAYLIST_ID,
      }),
    );
    mockPlaylistTracksAll.mockResolvedValue([
      playlistDetailTrackJoinRowFactory.fromTrackRow(
        playlistTrackRowFactory.build({
          track_key: "instance-9001:A1",
          track_position: "A1",
          instance_id: "instance-9001",
          track_title: "Track one",
          youtube_id: null,
          discogs_release_id: 249504,
        }),
      ),
    ] as never);
    mockCrateReleasesAll.mockResolvedValue([
      crateReleaseFactory.releaseDataFindManyRow(crateRelease),
    ] as never);
    mockPlaylistReleaseSnapshotsAll.mockResolvedValue([
      playlistReleaseSnapshotFindManyRowFactory.fromDiscogsRelease(
        emptyPlaylistSnapshot,
      ),
    ] as never);

    const payload = await loadPublicPlaylist(PLAYLIST_ID, {
      discogsHydration: "snapshotsOnly",
    });

    expect(payload?.releases[0]?.basic_information.cover_image).toBe(
      "https://i.discogs.com/crate-cover.jpg",
    );
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
    expect(mockPlaylistReleaseSnapshotUpsert).toHaveBeenCalled();
  });

  it("when discogsHydration is snapshotsOnly on a public playlist, backfills missing art via snapshot map only", async () => {
    mockFindPublicPlaylistById.mockResolvedValue(
      publicPlaylistRowFactory.forSharedLoadTest({
        user_id: USER_ID,
        id: PLAYLIST_ID,
      }),
    );
    mockPlaylistTracksAll.mockResolvedValue([
      playlistDetailTrackJoinRowFactory.fromTrackRow(
        playlistTrackRowFactory.build({
          track_key: "instance-9001:A1",
          instance_id: "instance-9001",
          discogs_release_id: 249504,
        }),
      ),
    ] as never);
    mockCrateReleasesAll.mockResolvedValue([] as never);
    mockPlaylistReleaseSnapshotsAll.mockResolvedValue([] as never);

    await loadPublicPlaylist(PLAYLIST_ID, {
      discogsHydration: "snapshotsOnly",
    });

    expect(mockBackfillMissingDisplayArtInSnapshotMap).toHaveBeenCalledTimes(1);
    expect(mockHydratePublicPlaylistReleases).not.toHaveBeenCalled();
  });

  it("when discogsHydration is snapshotsOnly, does not call hydratePublicPlaylistReleases", async () => {
    mockFindPublicPlaylistById.mockResolvedValue(
      publicPlaylistRowFactory.forSharedLoadTest({
        user_id: USER_ID,
        id: PLAYLIST_ID,
      }),
    );
    mockPlaylistTracksAll.mockResolvedValue([
      playlistDetailTrackJoinRowFactory.fromTrackRow(
        playlistTrackRowFactory.build({
          track_key: "instance-9001:A1",
          track_position: "A1",
          instance_id: "instance-9001",
          track_title: "Track one",
          youtube_id: null,
          discogs_release_id: null,
        }),
      ),
    ] as never);
    mockCrateReleasesAll.mockResolvedValue([] as never);
    mockPlaylistReleaseSnapshotsAll.mockResolvedValue([] as never);

    await loadPublicPlaylist(PLAYLIST_ID, {
      discogsHydration: "snapshotsOnly",
    });

    expect(mockHydratePublicPlaylistReleases).not.toHaveBeenCalled();
    expect(mockPlaylistReleaseSnapshotUpsert).not.toHaveBeenCalled();
  });

  it("when playlist username is unset, resolves owner username for the payload", async () => {
    mockFindPublicPlaylistById.mockResolvedValue(
      publicPlaylistRowFactory.forSharedLoadTest({
        user_id: USER_ID,
        id: PLAYLIST_ID,
        username: null,
      }),
    );
    mockUsersFirst.mockResolvedValue(
      prismaUserFactory.build({ username: "collector" }),
    );
    mockPlaylistTracksAll.mockResolvedValue([] as never);
    mockCrateReleasesAll.mockResolvedValue([] as never);

    const payload = await loadPublicPlaylist(PLAYLIST_ID);

    expect(payload?.playlist.username).toBe("collector");
  });

  it("when a public playlist row is provided, skips findPublicPlaylistById", async () => {
    mockFindPublicPlaylistById.mockResolvedValue(null);
    mockPlaylistTracksAll.mockResolvedValue([] as never);
    mockCrateReleasesAll.mockResolvedValue([] as never);

    const payload = await loadPublicPlaylist(PLAYLIST_ID, {
      playlist: publicPlaylistRowFactory.forSharedLoadTest({
        user_id: USER_ID,
        id: PLAYLIST_ID,
      }),
    });

    expect(mockFindPublicPlaylistById).not.toHaveBeenCalled();
    expect(payload?.playlist.id).toBe(PLAYLIST_ID);
  });
});
