import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";

jest.mock("src/lib/fetchDiscogsReleaseRecord.server", () => ({
  fetchDiscogsReleaseRecord: jest.fn(),
}));

let hydratePublicPlaylistReleases: typeof import("src/lib/public-playlist-discogs.server")["hydratePublicPlaylistReleases"];
let mockFetchDiscogsReleaseRecord: jest.MockedFunction<
  typeof import("src/lib/fetchDiscogsReleaseRecord.server")["fetchDiscogsReleaseRecord"]
>;

describe("buildCollectionReleaseFromDiscogsDetail", () => {
  it("uses the primary image for cover_image instead of the Discogs thumb", async () => {
    const { buildCollectionReleaseFromDiscogsDetail } = await import(
      "src/lib/public-playlist-discogs.server"
    );
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      thumb: "https://i.discogs.com/small-thumb.jpg",
      images: [
        {
          type: "secondary",
          uri: "https://i.discogs.com/secondary.jpg",
        },
        {
          type: "primary",
          uri: "https://i.discogs.com/full-cover.jpg",
        },
      ],
    });

    const release = buildCollectionReleaseFromDiscogsDetail(
      detail,
      "instance-1",
    );

    expect(release.basic_information.cover_image).toBe(
      "https://i.discogs.com/full-cover.jpg",
    );
    expect(release.basic_information.thumb).toBe(
      "https://i.discogs.com/small-thumb.jpg",
    );
  });
});

describe("buildPublicPlaylistReleasesFromSnapshots", () => {
  it("returns one release per unique instance id in track order", async () => {
    const { buildPublicPlaylistReleasesFromSnapshots } = await import(
      "src/lib/public-playlist-discogs.server"
    );
    const release = releaseFactory.withDisplayDefaults({
      instance_id: "instance-a",
    });
    const tracks = [
      playlistTrackRowFactory.build({ instance_id: "instance-a" }),
      playlistTrackRowFactory.build({
        instance_id: "instance-a",
        track_key: "instance-a:B1",
        track_position: "B1",
      }),
    ];

    const snapshots = buildPublicPlaylistReleasesFromSnapshots({
      tracks,
      snapshotsByInstanceId: new Map([["instance-a", release]]),
    });

    expect(snapshots).toEqual([release]);
  });
});

describe("backfillMissingDisplayArtInSnapshotMap", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    const fetchModule = await import(
      "src/lib/fetchDiscogsReleaseRecord.server"
    );
    mockFetchDiscogsReleaseRecord = jest.mocked(
      fetchModule.fetchDiscogsReleaseRecord,
    );
  });

  it("when snapshots lack art but tracks have release ids, fetches Discogs and merges cover art", async () => {
    const { backfillMissingDisplayArtInSnapshotMap } = await import(
      "src/lib/public-playlist-discogs.server"
    );
    const { DISCOGS_THROTTLE_CALLERS } = await import(
      "src/constants/discogsThrottleCaller.constants"
    );
    const discogsId = 249504;
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: discogsId,
      images: [
        {
          type: "primary",
          uri: "https://i.discogs.com/fetched-cover.jpg",
        },
      ],
    });

    mockFetchDiscogsReleaseRecord.mockResolvedValue({
      release: detail,
      usedAuthenticatedSession: false,
    });

    const snapshot = releaseFactory.build({
      instance_id: "instance-9001",
      basic_information: {
        ...releaseFactory.build().basic_information,
        id: discogsId,
        thumb: "",
        cover_image: "",
      },
    });
    const snapshotsByInstanceId = new Map([["instance-9001", snapshot]]);
    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "instance-9001",
        discogs_release_id: discogsId,
      }),
    ];

    const backfilled = await backfillMissingDisplayArtInSnapshotMap({
      tracks,
      snapshotsByInstanceId,
      throttleCaller: DISCOGS_THROTTLE_CALLERS.publicPlaylistHydrate,
    });

    expect(mockFetchDiscogsReleaseRecord).toHaveBeenCalledTimes(1);
    expect(backfilled).toHaveLength(1);
    expect(
      snapshotsByInstanceId.get("instance-9001")?.basic_information.cover_image,
    ).toBe("https://i.discogs.com/fetched-cover.jpg");
  });

  it("when snapshots already include display art, does not call Discogs", async () => {
    const { backfillMissingDisplayArtInSnapshotMap } = await import(
      "src/lib/public-playlist-discogs.server"
    );
    const { DISCOGS_THROTTLE_CALLERS } = await import(
      "src/constants/discogsThrottleCaller.constants"
    );
    const snapshot = releaseFactory.withDisplayDefaults({
      instance_id: "instance-9001",
    });
    const snapshotsByInstanceId = new Map([["instance-9001", snapshot]]);

    const backfilled = await backfillMissingDisplayArtInSnapshotMap({
      tracks: [
        playlistTrackRowFactory.opening({
          instance_id: "instance-9001",
          discogs_release_id: snapshot.basic_information.id ?? 1,
        }),
      ],
      snapshotsByInstanceId,
      throttleCaller: DISCOGS_THROTTLE_CALLERS.publicPlaylistHydrate,
    });

    expect(mockFetchDiscogsReleaseRecord).not.toHaveBeenCalled();
    expect(backfilled).toEqual([]);
  });
});

describe("hydratePublicPlaylistReleases", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    const [serverModule, fetchModule] = await Promise.all([
      import("src/lib/public-playlist-discogs.server"),
      import("src/lib/fetchDiscogsReleaseRecord.server"),
    ]);
    hydratePublicPlaylistReleases = serverModule.hydratePublicPlaylistReleases;
    mockFetchDiscogsReleaseRecord = jest.mocked(
      fetchModule.fetchDiscogsReleaseRecord,
    );
  });

  it("fetches Discogs release details for tracks with a stored release id", async () => {
    const release = releaseFactory.withDisplayDefaults({
      instance_id: "instance-9001",
    });
    const discogsId = release.basic_information.id ?? 900001;
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: discogsId,
      title: "Fetched album",
      thumb: "https://i.discogs.com/fetched.jpg",
    });

    mockFetchDiscogsReleaseRecord.mockResolvedValue({
      release: detail,
      usedAuthenticatedSession: false,
    });

    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "instance-9001",
        discogs_release_id: discogsId,
      }),
    ];

    const hydrated = await hydratePublicPlaylistReleases({
      tracks,
      crateSnapshotsByInstanceId: new Map(),
    });

    expect(mockFetchDiscogsReleaseRecord).toHaveBeenCalled();
    expect(hydrated).toHaveLength(1);
    expect(hydrated[0]?.instance_id).toBe("instance-9001");
    expect(hydrated[0]?.basic_information.title).toBe("Fetched album");
    expect(hydrated[0]?.basic_information.thumb).toBe(
      "https://i.discogs.com/fetched.jpg",
    );
    expect(hydrated[0]?.basic_information.cover_image).toBe(
      "https://i.discogs.com/fetched.jpg",
    );
  });

  it("when crate snapshots exist for every track instance, does not call Discogs", async () => {
    const snapshot = releaseFactory.withDisplayDefaults({
      instance_id: "instance-9001",
    });
    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "instance-9001",
        discogs_release_id: snapshot.basic_information.id ?? 900001,
      }),
    ];

    const hydrated = await hydratePublicPlaylistReleases({
      tracks,
      crateSnapshotsByInstanceId: new Map([["instance-9001", snapshot]]),
    });

    expect(mockFetchDiscogsReleaseRecord).not.toHaveBeenCalled();
    expect(hydrated).toEqual([snapshot]);
  });

  it("when only some instances lack crate snapshots, fetches missing release ids only", async () => {
    const snapshot = releaseFactory.withDisplayDefaults({
      instance_id: "instance-a",
    });
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 202,
      title: "Fetched for B",
    });

    mockFetchDiscogsReleaseRecord.mockResolvedValue({
      release: detail,
      usedAuthenticatedSession: false,
    });

    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "instance-a",
        discogs_release_id: snapshot.basic_information.id ?? 101,
      }),
      playlistTrackRowFactory.build({
        instance_id: "instance-b",
        discogs_release_id: 202,
      }),
    ];

    const hydrated = await hydratePublicPlaylistReleases({
      tracks,
      crateSnapshotsByInstanceId: new Map([["instance-a", snapshot]]),
    });

    expect(mockFetchDiscogsReleaseRecord).toHaveBeenCalledTimes(1);
    expect(hydrated).toHaveLength(2);
    expect(hydrated[0]?.instance_id).toBe("instance-a");
    expect(hydrated[1]?.basic_information.title).toBe("Fetched for B");
  });

  it("when many unique release ids need fetch, fetches each id in track order", async () => {
    mockFetchDiscogsReleaseRecord.mockImplementation(
      async (params: { releaseUrl: string }) => {
        const id = params.releaseUrl.split("/").pop() ?? "";
        return {
          release: discogsReleaseJsonFactory.withTracklistAndVideos({
            id: Number(id),
            title: `Release ${id}`,
          }),
          usedAuthenticatedSession: false,
        };
      },
    );

    const trackCount = 10;
    const tracks = Array.from({ length: trackCount }, (_, index) =>
      playlistTrackRowFactory.build({
        instance_id: `instance-${index}`,
        discogs_release_id: 1000 + index,
      }),
    );

    await hydratePublicPlaylistReleases({
      tracks,
      crateSnapshotsByInstanceId: new Map(),
    });

    expect(mockFetchDiscogsReleaseRecord).toHaveBeenCalledTimes(trackCount);
  });

  it("when multiple unique release ids are needed, fetches them sequentially through the Discogs throttle", async () => {
    let inflight = 0;
    let maxInflight = 0;

    mockFetchDiscogsReleaseRecord.mockImplementation(async () => {
      inflight += 1;
      maxInflight = Math.max(maxInflight, inflight);
      await new Promise((resolve) => {
        setTimeout(resolve, 10);
      });
      inflight -= 1;
      return {
        release: discogsReleaseJsonFactory.withTracklistAndVideos(),
        usedAuthenticatedSession: false,
      };
    });

    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "instance-a",
        discogs_release_id: 101,
      }),
      playlistTrackRowFactory.build({
        instance_id: "instance-b",
        discogs_release_id: 202,
      }),
    ];

    await hydratePublicPlaylistReleases({
      tracks,
      crateSnapshotsByInstanceId: new Map(),
    });

    expect(mockFetchDiscogsReleaseRecord).toHaveBeenCalledTimes(2);
    expect(maxInflight).toBe(1);
  });
});
