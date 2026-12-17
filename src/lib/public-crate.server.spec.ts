import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { LOGIN_DEMO_PUBLIC_CRATE_ID } from "src/constants/publicCrate.constants";
import { crateFactory } from "src/tests/factories/Crate.factory";
import { crateIdRowFactory } from "src/tests/factories/CrateQueryPrisma.factory";
import { publicCrateRowFactory } from "src/tests/factories/PublicCrateRow.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const CANONICAL_OWNER_PUBLIC_CRATE_SEED_ID =
  "cccccccc-cccc-cccc-cccc-cccccccccccc";

jest.mock("next/cache", () => ({
  cacheLife: jest.fn(),
  cacheTag: jest.fn(),
}));

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/sentry/reportInfrastructureFailure", () => ({
  reportInfrastructureFailure: jest.fn(),
}));

jest.mock("src/lib/public-crate-load.server", () => ({
  loadPublicCrate: jest.fn(),
  mapPublicCrateHttpPayloadToClientResponse: jest.fn(),
}));

jest.mock("src/lib/public-crate-query.server", () => ({
  findPublicCrateById: jest.fn(),
}));

jest.mock("src/lib/crate-preview.server", () => ({
  fetchPublicCrateCoverThumbUrls: jest.fn(),
}));

jest.mock("src/lib/public-share-username.server", () => ({
  resolvePublicShareUsername: jest.fn(),
}));

jest.mock("src/lib/public-share-canonical-owner.server", () => ({
  listCanonicalOwnerPublicCrateSeedIds: jest.fn(async () => [
    "cccccccc-cccc-cccc-cccc-cccccccccccc",
  ]),
}));

type DbModule = typeof import("src/lib/db");

let getPublicCrateIdsForStaticGeneration: typeof import("src/lib/public-crate.server")["getPublicCrateIdsForStaticGeneration"];
let getPublicCrateForOg: typeof import("src/lib/public-crate.server")["getPublicCrateForOg"];
let mockCratesAll: jest.MockedFunction<DbModule["orm"]["Crates"]["all"]>;
let mockFindPublicCrateById: jest.MockedFunction<
  typeof import("src/lib/public-crate-query.server")["findPublicCrateById"]
>;
let mockCountRows: jest.MockedFunction<DbModule["countRows"]>;
let mockFetchPublicCrateCoverThumbUrls: jest.MockedFunction<
  typeof import("src/lib/crate-preview.server")["fetchPublicCrateCoverThumbUrls"]
>;
let mockResolvePublicShareUsername: jest.MockedFunction<
  typeof import("src/lib/public-share-username.server")["resolvePublicShareUsername"]
>;

describe("getPublicCrateIdsForStaticGeneration", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.POSTGRES_URL =
      "postgres://user:pass@db.prisma.io:5432/postgres?sslmode=require";

    const [serverModule, db] = await Promise.all([
      import("src/lib/public-crate.server"),
      import("src/lib/db"),
    ]);
    getPublicCrateIdsForStaticGeneration =
      serverModule.getPublicCrateIdsForStaticGeneration;
    mockCratesAll = jest.mocked(db.orm.Crates.all);

    const ownerModule = await import(
      "src/lib/public-share-canonical-owner.server"
    );
    jest
      .mocked(ownerModule.listCanonicalOwnerPublicCrateSeedIds)
      .mockResolvedValue([CANONICAL_OWNER_PUBLIC_CRATE_SEED_ID]);
  });

  afterEach(() => {
    delete process.env.POSTGRES_URL;
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.NEXT_PHASE;
  });

  it("when no runtime database URL is configured, returns an empty fallback list", async () => {
    delete process.env.POSTGRES_URL;
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;

    await expect(getPublicCrateIdsForStaticGeneration(25)).resolves.toEqual([]);
    expect(mockCratesAll).not.toHaveBeenCalled();
  });

  it("when query returns no public crates, returns canonical owner seed id", async () => {
    mockCratesAll.mockResolvedValue([]);

    await expect(getPublicCrateIdsForStaticGeneration(25)).resolves.toEqual([
      CANONICAL_OWNER_PUBLIC_CRATE_SEED_ID,
    ]);
  });

  it("when public crates exist, returns fallback ids plus crate ids", async () => {
    delete process.env.POSTGRES_URL;
    process.env.DATABASE_URL =
      "postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require";
    mockCratesAll.mockResolvedValue([
      crateIdRowFactory.build({ id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" }),
      crateIdRowFactory.build({ id: "ffffffff-1111-2222-3333-444444444444" }),
    ] as Awaited<ReturnType<typeof mockCratesAll>>);

    await expect(getPublicCrateIdsForStaticGeneration(25)).resolves.toEqual([
      CANONICAL_OWNER_PUBLIC_CRATE_SEED_ID,
      "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      "ffffffff-1111-2222-3333-444444444444",
    ]);
    expect(dbMock.orm.Crates.where).toHaveBeenCalledWith({ private: false });
    expect(dbMock.orm.Crates.limit).toHaveBeenCalledWith(25);
  });

  it("when build query returns no public crates, returns demo crate id", async () => {
    process.env.NEXT_PHASE = "phase-production-build";
    mockCratesAll.mockResolvedValue([]);

    await expect(getPublicCrateIdsForStaticGeneration(25)).resolves.toEqual([
      LOGIN_DEMO_PUBLIC_CRATE_ID,
      CANONICAL_OWNER_PUBLIC_CRATE_SEED_ID,
    ]);
  });

  it("when query fails, returns canonical owner seed id for generateStaticParams", async () => {
    mockCratesAll.mockRejectedValue(new Error("too many connections"));

    await expect(getPublicCrateIdsForStaticGeneration(25)).resolves.toEqual([
      CANONICAL_OWNER_PUBLIC_CRATE_SEED_ID,
    ]);

    const { reportInfrastructureFailure } = await import(
      "src/lib/sentry/reportInfrastructureFailure"
    );
    expect(reportInfrastructureFailure).toHaveBeenCalled();
  });

  it("when build query fails during production build, returns demo crate id", async () => {
    process.env.NEXT_PHASE = "phase-production-build";
    mockCratesAll.mockRejectedValue(new Error("too many connections"));

    await expect(getPublicCrateIdsForStaticGeneration(25)).resolves.toEqual([
      LOGIN_DEMO_PUBLIC_CRATE_ID,
      CANONICAL_OWNER_PUBLIC_CRATE_SEED_ID,
    ]);

    const { reportInfrastructureFailure } = await import(
      "src/lib/sentry/reportInfrastructureFailure"
    );
    expect(reportInfrastructureFailure).toHaveBeenCalled();
  });

  it("when list fails and fallbacks are empty, returns an empty id list", async () => {
    mockCratesAll.mockRejectedValue(new Error("too many connections"));

    const ownerModule = await import(
      "src/lib/public-share-canonical-owner.server"
    );
    jest
      .mocked(ownerModule.listCanonicalOwnerPublicCrateSeedIds)
      .mockResolvedValue([]);

    await expect(getPublicCrateIdsForStaticGeneration(25)).resolves.toEqual([]);
  });

  it("when list and canonical owner lookups fail during production build, still returns demo crate id", async () => {
    process.env.NEXT_PHASE = "phase-production-build";
    mockCratesAll.mockRejectedValue(new Error("too many connections"));

    const ownerModule = await import(
      "src/lib/public-share-canonical-owner.server"
    );
    jest
      .mocked(ownerModule.listCanonicalOwnerPublicCrateSeedIds)
      .mockRejectedValue(new Error("connection reset"));

    await expect(getPublicCrateIdsForStaticGeneration(25)).resolves.toEqual([
      LOGIN_DEMO_PUBLIC_CRATE_ID,
    ]);
  });
});

describe("getPublicCrateForOg", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.DATABASE_URL =
      "postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require";

    const [serverModule, queryModule, db] = await Promise.all([
      import("src/lib/public-crate.server"),
      import("src/lib/public-crate-query.server"),
      import("src/lib/db"),
    ]);
    getPublicCrateForOg = serverModule.getPublicCrateForOg;
    mockFindPublicCrateById = jest.mocked(queryModule.findPublicCrateById);
    mockCountRows = jest.mocked(db.countRows);
    const previewModule = await import("src/lib/crate-preview.server");
    mockFetchPublicCrateCoverThumbUrls = jest.mocked(
      previewModule.fetchPublicCrateCoverThumbUrls,
    );
    const usernameModule = await import("src/lib/public-share-username.server");
    mockResolvePublicShareUsername = jest.mocked(
      usernameModule.resolvePublicShareUsername,
    );
  });

  afterEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;
  });

  it("returns crate name, resolved username, and cover thumb urls", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    const publicCrateRow = publicCrateRowFactory.build({
      userId: 42,
      id: crateId,
      name: "Gig crate",
      username: null,
    });
    mockFindPublicCrateById.mockResolvedValue(publicCrateRow);
    mockResolvePublicShareUsername.mockResolvedValue("dj-crate");
    mockFetchPublicCrateCoverThumbUrls.mockResolvedValue([
      "https://example.com/1.jpg",
      "https://example.com/2.jpg",
    ]);
    mockCountRows.mockResolvedValue(8);

    await expect(getPublicCrateForOg(crateId)).resolves.toEqual({
      name: "Gig crate",
      username: "dj-crate",
      coverThumbUrls: [
        "https://example.com/1.jpg",
        "https://example.com/2.jpg",
      ],
      releaseCount: 8,
      updatedAt: publicCrateRow.updatedAt,
    });
  });

  it("when the crate is missing, returns null", async () => {
    mockFindPublicCrateById.mockResolvedValue(null);

    await expect(
      getPublicCrateForOg("11111111-2222-3333-4444-555555555555"),
    ).resolves.toBeNull();
  });

  it("when no runtime database URL is configured, returns null without querying", async () => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;

    await expect(
      getPublicCrateForOg("11111111-2222-3333-4444-555555555555"),
    ).resolves.toBeNull();

    expect(mockFindPublicCrateById).not.toHaveBeenCalled();
  });
});

describe("getPublicCrateMetadataForPage", () => {
  let getPublicCrateMetadataForPage: typeof import("src/lib/public-crate.server")["getPublicCrateMetadataForPage"];

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.DATABASE_URL =
      "postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require";

    const [serverModule, queryModule, db] = await Promise.all([
      import("src/lib/public-crate.server"),
      import("src/lib/public-crate-query.server"),
      import("src/lib/db"),
    ]);
    getPublicCrateMetadataForPage = serverModule.getPublicCrateMetadataForPage;
    mockFindPublicCrateById = jest.mocked(queryModule.findPublicCrateById);
    mockCountRows = jest.mocked(db.countRows);
  });

  afterEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;
  });

  it("when no runtime database URL is configured, returns null without querying", async () => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;

    await expect(
      getPublicCrateMetadataForPage("11111111-2222-3333-4444-555555555555"),
    ).resolves.toBeNull();

    expect(mockFindPublicCrateById).not.toHaveBeenCalled();
  });

  it("when the crate id is invalid, returns null without querying", async () => {
    await expect(
      getPublicCrateMetadataForPage("not-a-uuid"),
    ).resolves.toBeNull();
    expect(mockFindPublicCrateById).not.toHaveBeenCalled();
  });

  it("returns crate metadata and release count for a public crate", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    mockCountRows.mockResolvedValue(42);
    mockFindPublicCrateById.mockResolvedValue(
      publicCrateRowFactory.build({
        userId: 7,
        id: crateId,
        name: "Weekend picks",
        username: "collector",
      }),
    );

    await expect(getPublicCrateMetadataForPage(crateId)).resolves.toEqual({
      crate: { name: "Weekend picks", username: "collector" },
      pagination: { total: 42 },
    });
  });
});

describe("getPublicCrateForPage", () => {
  let getPublicCrateForPage: typeof import("src/lib/public-crate.server")["getPublicCrateForPage"];
  let mockLoadPublicCrate: jest.MockedFunction<
    typeof import("src/lib/public-crate-load.server")["loadPublicCrate"]
  >;
  let mockMapPublicCrateHttpPayloadToClientResponse: jest.MockedFunction<
    typeof import("src/lib/public-crate-load.server")["mapPublicCrateHttpPayloadToClientResponse"]
  >;

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.DATABASE_URL =
      "postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require";

    const [serverModule, loadModule] = await Promise.all([
      import("src/lib/public-crate.server"),
      import("src/lib/public-crate-load.server"),
    ]);
    getPublicCrateForPage = serverModule.getPublicCrateForPage;
    mockLoadPublicCrate = jest.mocked(loadModule.loadPublicCrate);
    mockMapPublicCrateHttpPayloadToClientResponse = jest.mocked(
      loadModule.mapPublicCrateHttpPayloadToClientResponse,
    );
  });

  afterEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;
  });

  it("when no runtime database URL is configured, returns null without querying", async () => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;

    await expect(
      getPublicCrateForPage("11111111-2222-3333-4444-555555555555"),
    ).resolves.toBeNull();

    expect(mockLoadPublicCrate).not.toHaveBeenCalled();
  });

  it("returns null without calling loadPublicCrate when the crate id is invalid", async () => {
    await expect(getPublicCrateForPage("not-a-uuid")).resolves.toBeNull();
    expect(mockLoadPublicCrate).not.toHaveBeenCalled();
  });

  it("maps the HTTP payload into the client response shape", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    const httpPayload = {
      crate: {
        id: crateId,
        name: "Weekend picks",
        username: "collector",
        is_default: false,
        private: false,
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-02T00:00:00.000Z",
      },
      releases: [],
      pagination: {
        page: 1,
        pageSize: 0,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
    const clientPayload = {
      crate: crateFactory.build({
        id: crateId,
        name: "Weekend picks",
        username: "collector",
        private: false,
      }),
      releases: [],
      markers: [],
      pagination: httpPayload.pagination,
    };

    mockLoadPublicCrate.mockResolvedValue(httpPayload);
    mockMapPublicCrateHttpPayloadToClientResponse.mockReturnValue(
      clientPayload,
    );

    await expect(getPublicCrateForPage(crateId)).resolves.toEqual(
      clientPayload,
    );
    expect(mockLoadPublicCrate).toHaveBeenCalledWith(
      crateId,
      expect.objectContaining({
        pagination: expect.objectContaining({ all: true }),
        viewer: null,
      }),
    );
  });

  it("returns null when loadPublicCrate finds no public crate", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    mockLoadPublicCrate.mockResolvedValue(null);

    await expect(getPublicCrateForPage(crateId)).resolves.toBeNull();
    expect(
      mockMapPublicCrateHttpPayloadToClientResponse,
    ).not.toHaveBeenCalled();
  });

  it("rethrows and reports infrastructure failure when loadPublicCrate throws", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    const loadError = new Error("database unavailable");
    mockLoadPublicCrate.mockRejectedValue(loadError);

    const { reportInfrastructureFailure } = jest.requireMock<
      typeof import("src/lib/sentry/reportInfrastructureFailure")
    >("src/lib/sentry/reportInfrastructureFailure");

    await expect(getPublicCrateForPage(crateId)).rejects.toThrow(loadError);
    expect(reportInfrastructureFailure).toHaveBeenCalledWith(
      "public_crate",
      loadError,
      {
        operation: "page_payload",
        crateId,
      },
    );
  });
});
