import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_ID } from "src/constants/publicPlaylist.constants";
import { playlistIdRowFactory } from "src/tests/factories/PlaylistQueryPrisma.factory";
import { publicPlaylistResponseFactory } from "src/tests/factories/PublicPlaylistResponse.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

jest.mock("next/cache", () => ({
  cacheLife: jest.fn(),
  cacheTag: jest.fn(),
}));

const dbMock = createDbModuleMock();

const CANONICAL_OWNER_PUBLIC_PLAYLIST_SEED_ID =
  "dddddddd-dddd-dddd-dddd-dddddddddddd";

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/sentry/reportInfrastructureFailure", () => ({
  reportInfrastructureFailure: jest.fn(),
}));

jest.mock("src/lib/public-playlist-load.server", () => ({
  loadPublicPlaylist: jest.fn(),
}));

jest.mock("src/lib/public-share-canonical-owner.server", () => ({
  listCanonicalOwnerPublicPlaylistSeedIds: jest.fn(async () => [
    "dddddddd-dddd-dddd-dddd-dddddddddddd",
  ]),
}));

let getPublicPlaylistIdsForStaticGeneration: typeof import("src/lib/public-playlist.server")["getPublicPlaylistIdsForStaticGeneration"];
let getPublicPlaylistForPage: typeof import("src/lib/public-playlist.server")["getPublicPlaylistForPage"];
let getPublicPlaylistForOg: typeof import("src/lib/public-playlist.server")["getPublicPlaylistForOg"];
type DbModule = typeof import("src/lib/db");

let mockPlaylistsAll: jest.MockedFunction<DbModule["orm"]["Playlists"]["all"]>;
let mockLoadPublicPlaylist: jest.MockedFunction<
  typeof import("src/lib/public-playlist-load.server")["loadPublicPlaylist"]
>;

describe("getPublicPlaylistIdsForStaticGeneration", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.DATABASE_URL =
      "postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require";

    const [serverModule, db, loadModule] = await Promise.all([
      import("src/lib/public-playlist.server"),
      import("src/lib/db"),
      import("src/lib/public-playlist-load.server"),
    ]);
    getPublicPlaylistIdsForStaticGeneration =
      serverModule.getPublicPlaylistIdsForStaticGeneration;
    getPublicPlaylistForPage = serverModule.getPublicPlaylistForPage;
    mockPlaylistsAll = jest.mocked(db.orm.Playlists.all);
    mockLoadPublicPlaylist = jest.mocked(loadModule.loadPublicPlaylist);
    mockPlaylistsAll.mockReset();
    mockPlaylistsAll.mockResolvedValue([]);
    mockLoadPublicPlaylist.mockReset();

    const ownerModule = await import(
      "src/lib/public-share-canonical-owner.server"
    );
    jest
      .mocked(ownerModule.listCanonicalOwnerPublicPlaylistSeedIds)
      .mockResolvedValue([CANONICAL_OWNER_PUBLIC_PLAYLIST_SEED_ID]);
  });

  afterEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;
    delete process.env.NEXT_PHASE;
    delete process.env.NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED;
  });

  it("when no runtime database URL is configured, returns an empty fallback list", async () => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;

    await expect(getPublicPlaylistIdsForStaticGeneration(25)).resolves.toEqual(
      [],
    );
    expect(mockPlaylistsAll).not.toHaveBeenCalled();
  });

  it("when query returns no public playlists, returns canonical owner seed id", async () => {
    mockPlaylistsAll.mockResolvedValue([]);

    await expect(getPublicPlaylistIdsForStaticGeneration(25)).resolves.toEqual([
      CANONICAL_OWNER_PUBLIC_PLAYLIST_SEED_ID,
    ]);
  });

  it("when build query returns no public playlists, returns demo playlist id", async () => {
    process.env.NEXT_PHASE = "phase-production-build";
    mockPlaylistsAll.mockResolvedValue([]);

    await expect(getPublicPlaylistIdsForStaticGeneration(25)).resolves.toEqual([
      LOGIN_DEMO_PUBLIC_PLAYLIST_ID,
      CANONICAL_OWNER_PUBLIC_PLAYLIST_SEED_ID,
    ]);
  });

  it("when query fails, returns canonical owner seed id for generateStaticParams", async () => {
    const { reportInfrastructureFailure } = await import(
      "src/lib/sentry/reportInfrastructureFailure"
    );
    const reportFailure = jest.mocked(reportInfrastructureFailure);
    mockPlaylistsAll.mockRejectedValue(new Error("too many connections"));

    await expect(getPublicPlaylistIdsForStaticGeneration(25)).resolves.toEqual([
      CANONICAL_OWNER_PUBLIC_PLAYLIST_SEED_ID,
    ]);

    expect(reportFailure).toHaveBeenCalledWith(
      "public_playlist",
      expect.objectContaining({ message: "too many connections" }),
      { operation: "static_generation" },
    );
  });

  it("when query fails during production build, returns demo playlist id", async () => {
    const { reportInfrastructureFailure } = await import(
      "src/lib/sentry/reportInfrastructureFailure"
    );
    const reportFailure = jest.mocked(reportInfrastructureFailure);
    process.env.NEXT_PHASE = "phase-production-build";
    mockPlaylistsAll.mockRejectedValue(new Error("too many connections"));

    await expect(getPublicPlaylistIdsForStaticGeneration(25)).resolves.toEqual([
      LOGIN_DEMO_PUBLIC_PLAYLIST_ID,
      CANONICAL_OWNER_PUBLIC_PLAYLIST_SEED_ID,
    ]);

    expect(reportFailure).toHaveBeenCalledWith(
      "public_playlist",
      expect.objectContaining({ message: "too many connections" }),
      { operation: "static_generation" },
    );
  });

  it("when list fails and fallbacks are empty, returns an empty id list", async () => {
    mockPlaylistsAll.mockRejectedValue(new Error("too many connections"));

    const ownerModule = await import(
      "src/lib/public-share-canonical-owner.server"
    );
    jest
      .mocked(ownerModule.listCanonicalOwnerPublicPlaylistSeedIds)
      .mockResolvedValue([]);

    await expect(getPublicPlaylistIdsForStaticGeneration(25)).resolves.toEqual(
      [],
    );
  });

  it("when list and canonical owner lookups fail during production build, still returns demo playlist id", async () => {
    process.env.NEXT_PHASE = "phase-production-build";
    mockPlaylistsAll.mockRejectedValue(new Error("too many connections"));

    const ownerModule = await import(
      "src/lib/public-share-canonical-owner.server"
    );
    jest
      .mocked(ownerModule.listCanonicalOwnerPublicPlaylistSeedIds)
      .mockRejectedValue(new Error("connection reset"));

    await expect(getPublicPlaylistIdsForStaticGeneration(25)).resolves.toEqual([
      LOGIN_DEMO_PUBLIC_PLAYLIST_ID,
    ]);
  });

  it("when public playlists exist, returns fallback ids plus playlist ids", async () => {
    mockPlaylistsAll.mockResolvedValue([
      playlistIdRowFactory.build({ id: "playlist-a" }),
      playlistIdRowFactory.build({ id: "playlist-b" }),
    ] as Awaited<ReturnType<typeof mockPlaylistsAll>>);

    await expect(getPublicPlaylistIdsForStaticGeneration(25)).resolves.toEqual([
      CANONICAL_OWNER_PUBLIC_PLAYLIST_SEED_ID,
      "playlist-a",
      "playlist-b",
    ]);
  });

  it("when public playlists exist during E2E build, returns demo id first", async () => {
    process.env.NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED = "1";
    mockPlaylistsAll.mockResolvedValue([
      playlistIdRowFactory.build({ id: "playlist-a" }),
    ] as Awaited<ReturnType<typeof mockPlaylistsAll>>);

    await expect(getPublicPlaylistIdsForStaticGeneration(25)).resolves.toEqual([
      LOGIN_DEMO_PUBLIC_PLAYLIST_ID,
      CANONICAL_OWNER_PUBLIC_PLAYLIST_SEED_ID,
      "playlist-a",
    ]);
  });
});

describe("getPublicPlaylistForPage", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.DATABASE_URL =
      "postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require";

    const [serverModule, loadModule] = await Promise.all([
      import("src/lib/public-playlist.server"),
      import("src/lib/public-playlist-load.server"),
    ]);
    getPublicPlaylistForPage = serverModule.getPublicPlaylistForPage;
    mockLoadPublicPlaylist = jest.mocked(loadModule.loadPublicPlaylist);
    mockLoadPublicPlaylist.mockReset();
  });

  afterEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;
  });

  it("when the playlist id is invalid, returns null without loading tracks", async () => {
    await expect(getPublicPlaylistForPage("not-a-uuid")).resolves.toBeNull();
    expect(mockLoadPublicPlaylist).not.toHaveBeenCalled();
  });

  it("when loadPublicPlaylist succeeds, returns the payload", async () => {
    const payload = publicPlaylistResponseFactory.build();
    mockLoadPublicPlaylist.mockResolvedValue(payload);

    await expect(
      getPublicPlaylistForPage(payload.playlist.id),
    ).resolves.toEqual({
      ...payload,
      tracks: payload.tracks.map((track) => ({
        ...track,
        viewerVote: track.viewerVote ?? null,
      })),
    });
    expect(mockLoadPublicPlaylist).toHaveBeenCalledWith(payload.playlist.id, {
      discogsHydration: "snapshotsOnly",
    });
  });

  it("when loadPublicPlaylist throws, rethrows so page loaders can fall back to metadata", async () => {
    const playlistId = "22222222-3333-4444-5555-666666666666";
    mockLoadPublicPlaylist.mockRejectedValue(new Error("database unavailable"));

    await expect(getPublicPlaylistForPage(playlistId)).rejects.toThrow(
      "database unavailable",
    );
  });
});

describe("getPublicPlaylistForOg", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.DATABASE_URL =
      "postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require";

    const [serverModule, loadModule] = await Promise.all([
      import("src/lib/public-playlist.server"),
      import("src/lib/public-playlist-load.server"),
    ]);
    getPublicPlaylistForOg = serverModule.getPublicPlaylistForOg;
    mockLoadPublicPlaylist = jest.mocked(loadModule.loadPublicPlaylist);
    mockLoadPublicPlaylist.mockReset();
  });

  afterEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;
  });

  it("when loadPublicPlaylist succeeds, returns name, username, and up to four cover urls", async () => {
    const payload = publicPlaylistResponseFactory.build({
      mosaicThumbUrls: [
        "https://i.discogs.com/0.jpg",
        "https://i.discogs.com/1.jpg",
        "https://i.discogs.com/2.jpg",
        "https://i.discogs.com/3.jpg",
        "https://i.discogs.com/4.jpg",
      ],
    });
    mockLoadPublicPlaylist.mockResolvedValue(payload);

    await expect(getPublicPlaylistForOg(payload.playlist.id)).resolves.toEqual({
      name: payload.playlist.name,
      username: payload.playlist.username,
      coverThumbUrls: payload.mosaicThumbUrls.slice(0, 4),
      trackCount: payload.tracks.length,
      updatedAt: payload.playlist.updated_at,
    });
    expect(mockLoadPublicPlaylist).toHaveBeenCalledWith(payload.playlist.id, {
      discogsHydration: "snapshotsOnly",
    });
  });

  it("when the playlist is missing, returns null", async () => {
    mockLoadPublicPlaylist.mockResolvedValue(null);

    await expect(
      getPublicPlaylistForOg("11111111-2222-3333-4444-555555555555"),
    ).resolves.toBeNull();
  });
});

describe("when no runtime database URL is configured", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;
  });

  it("getPublicPlaylistMetadataForPage returns null without querying Prisma", async () => {
    const { getPublicPlaylistMetadataForPage } = await import(
      "src/lib/public-playlist.server"
    );

    await expect(
      getPublicPlaylistMetadataForPage("11111111-2222-3333-4444-555555555555"),
    ).resolves.toBeNull();
  });

  it("getPublicPlaylistForPage returns null without calling loadPublicPlaylist", async () => {
    const loadModule = await import("src/lib/public-playlist-load.server");
    const loadSpy = jest.mocked(loadModule.loadPublicPlaylist);
    loadSpy.mockReset();
    const { getPublicPlaylistForPage } = await import(
      "src/lib/public-playlist.server"
    );

    await expect(
      getPublicPlaylistForPage("11111111-2222-3333-4444-555555555555"),
    ).resolves.toBeNull();

    expect(loadSpy).not.toHaveBeenCalled();
  });

  it("getPublicPlaylistForOg returns null without calling loadPublicPlaylist", async () => {
    const loadModule = await import("src/lib/public-playlist-load.server");
    const loadSpy = jest.mocked(loadModule.loadPublicPlaylist);
    loadSpy.mockReset();
    const { getPublicPlaylistForOg } = await import(
      "src/lib/public-playlist.server"
    );

    await expect(
      getPublicPlaylistForOg("11111111-2222-3333-4444-555555555555"),
    ).resolves.toBeNull();

    expect(loadSpy).not.toHaveBeenCalled();
  });
});
