import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { publicCrateRowFactory } from "src/tests/factories/PublicCrateRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/public-crate-query.server", () => ({
  findPublicCrateById: jest.fn(),
}));

jest.mock("src/lib/crate-layout-query.server", () => ({
  findCrateReleasesForLayout: jest.fn(),
}));

jest.mock("src/lib/public-share-username.server", () => ({
  resolvePublicShareUsername: jest.fn(),
}));

jest.mock("src/lib/db", () => dbMock);

type LoadModule = typeof import("src/lib/public-crate-load.server");
type QueryModule = typeof import("src/lib/public-crate-query.server");
type LayoutModule = typeof import("src/lib/crate-layout-query.server");
type UsernameModule = typeof import("src/lib/public-share-username.server");

const PUBLIC_CRATE_ID = "11111111-2222-3333-4444-555555555555";

let loadPublicCrate: LoadModule["loadPublicCrate"];
let mapPublicCrateHttpPayloadToClientResponse: LoadModule["mapPublicCrateHttpPayloadToClientResponse"];
let mockFindPublicCrateById: jest.MockedFunction<
  QueryModule["findPublicCrateById"]
>;
let mockFindCrateReleasesForLayout: jest.MockedFunction<
  LayoutModule["findCrateReleasesForLayout"]
>;
let mockResolvePublicShareUsername: jest.MockedFunction<
  UsernameModule["resolvePublicShareUsername"]
>;

beforeAll(async () => {
  const [loadModule, queryModule, layoutModule, usernameModule] =
    await Promise.all([
      import("src/lib/public-crate-load.server"),
      import("src/lib/public-crate-query.server"),
      import("src/lib/crate-layout-query.server"),
      import("src/lib/public-share-username.server"),
    ]);

  loadPublicCrate = loadModule.loadPublicCrate;
  mapPublicCrateHttpPayloadToClientResponse =
    loadModule.mapPublicCrateHttpPayloadToClientResponse;
  mockFindPublicCrateById = jest.mocked(queryModule.findPublicCrateById);
  mockFindCrateReleasesForLayout = jest.mocked(
    layoutModule.findCrateReleasesForLayout,
  );
  mockResolvePublicShareUsername = jest.mocked(
    usernameModule.resolvePublicShareUsername,
  );
});

describe("loadPublicCrate", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockResolvePublicShareUsername.mockResolvedValue("collector");
    dbMock.countRows.mockResolvedValue(0);
    mockFindCrateReleasesForLayout.mockResolvedValue([]);
  });

  it("returns null when the crate is missing or private", async () => {
    mockFindPublicCrateById.mockResolvedValue(null);

    await expect(
      loadPublicCrate(PUBLIC_CRATE_ID, {
        pagination: {
          skip: 0,
          take: 50,
          page: 1,
          pageSize: 50,
          all: false,
        },
      }),
    ).resolves.toBeNull();
  });

  it("maps public release snapshots in sort order", async () => {
    const release = releaseFactory.build({
      instance_id: "release-99",
      rating: 5,
    });
    mockFindPublicCrateById.mockResolvedValue(
      publicCrateRowFactory.build({
        id: PUBLIC_CRATE_ID,
        name: "Weekend crate",
        username: "collector",
      }),
    );
    dbMock.countRows.mockResolvedValue(1);
    mockFindCrateReleasesForLayout.mockResolvedValue([
      { release_data: release },
      { release_data: { instance_id: "skip-me" } },
    ] as Awaited<ReturnType<typeof mockFindCrateReleasesForLayout>>);

    const payload = await loadPublicCrate(PUBLIC_CRATE_ID, {
      pagination: {
        skip: 0,
        take: 50,
        page: 1,
        pageSize: 50,
        all: false,
      },
    });

    expect(payload?.releases).toHaveLength(1);
    expect(payload?.releases[0]?.instance_id).toBe("release-99");
    expect(payload?.releases[0]).not.toHaveProperty("rating");
    expect(
      mapPublicCrateHttpPayloadToClientResponse(payload!).releases,
    ).toHaveLength(1);
  });
});
