import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { CRATE_DETAIL_ALL_MAX } from "src/constants/crate";
import { publicCrateRowFactory } from "src/tests/factories/PublicCrateRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/public-crate-query.server", () => ({
  findPublicCrateById: jest.fn(),
}));

jest.mock("src/lib/ip-rate-limit", () => ({
  getIpRateLimitResponse: jest.fn(() => null),
  PUBLIC_CRATE_RATE_LIMIT_CONFIG: {},
}));

jest.mock("src/lib/auth-request", () => ({
  getOptionalVerifiedUserFromRequest: jest.fn(),
}));

jest.mock("src/lib/crate-layout-query.server", () => ({
  findCrateReleasesForLayout: jest.fn(),
}));

jest.mock("src/lib/api-helpers", () => {
  const actual = jest.requireActual("src/lib/api-helpers") as Record<
    string,
    unknown
  >;
  return {
    ...actual,
    logSanitizedApiRouteFailure: jest.fn(),
  };
});

jest.mock("src/lib/db", () => dbMock);

type RouteModule = typeof import("src/app/api/crates/public/[id]/route");
type PublicCrateQueryModule =
  typeof import("src/lib/public-crate-query.server");
type AuthRequestModule = typeof import("src/lib/auth-request");
type LayoutQueryModule = typeof import("src/lib/crate-layout-query.server");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type DbModule = typeof import("src/lib/db");

const PUBLIC_CRATE_ID = "11111111-2222-3333-4444-555555555555";
const OWNER_USER_ID = 123;

const publicCrateRow = publicCrateRowFactory.build({
  userId: OWNER_USER_ID,
  id: PUBLIC_CRATE_ID,
  name: "Public Crate",
  username: "public-user",
  isDefault: true,
});

let Get: RouteModule["GET"];
let mockFindPublicCrateById: jest.MockedFunction<
  PublicCrateQueryModule["findPublicCrateById"]
>;
let mockGetOptionalVerifiedUser: jest.MockedFunction<
  AuthRequestModule["getOptionalVerifiedUserFromRequest"]
>;
let mockFindCrateReleasesForLayout: jest.MockedFunction<
  LayoutQueryModule["findCrateReleasesForLayout"]
>;
let mockLogSanitizedApiRouteFailure: jest.MockedFunction<
  ApiHelpersModule["logSanitizedApiRouteFailure"]
>;
let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;
let mockCratesUpdate: jest.MockedFunction<
  DbModule["orm"]["Crates"]["updateFirst"]
>;

beforeAll(async () => {
  const [
    routeModule,
    publicCrateQuery,
    authRequest,
    layoutQuery,
    apiHelpers,
    db,
  ] = await Promise.all([
    import("src/app/api/crates/public/[id]/route"),
    import("src/lib/public-crate-query.server"),
    import("src/lib/auth-request"),
    import("src/lib/crate-layout-query.server"),
    import("src/lib/api-helpers"),
    import("src/lib/db"),
  ]);

  Get = routeModule.GET;
  mockFindPublicCrateById = jest.mocked(publicCrateQuery.findPublicCrateById);
  mockGetOptionalVerifiedUser = jest.mocked(
    authRequest.getOptionalVerifiedUserFromRequest,
  );
  mockFindCrateReleasesForLayout = jest.mocked(
    layoutQuery.findCrateReleasesForLayout,
  );
  mockLogSanitizedApiRouteFailure = jest.mocked(
    apiHelpers.logSanitizedApiRouteFailure,
  );
  mockUsersFirst = jest.mocked(db.orm.Users.first);
  mockCratesUpdate = jest.mocked(db.orm.Crates.updateFirst);
});

describe("GET /api/crates/public/[id]", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetOptionalVerifiedUser.mockResolvedValue(null);
    dbMock.countRows.mockResolvedValue(0);
    mockFindCrateReleasesForLayout.mockResolvedValue([]);
    mockUsersFirst.mockResolvedValue(null);
    mockCratesUpdate.mockResolvedValue(null);
  });

  it("returns 400 for invalid crate ids", async () => {
    const response = await Get(
      new NextRequest("http://localhost/api/crates/public/not-a-uuid"),
      {
        params: Promise.resolve({ id: "not-a-uuid" }),
      },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Invalid crate id",
    });
    expect(mockFindPublicCrateById).not.toHaveBeenCalled();
  });

  it("when the IP rate limit responds, returns that response without loading the crate", async () => {
    const { getIpRateLimitResponse } = await import("src/lib/ip-rate-limit");
    const rateLimited = NextResponse.json(
      { error: "Too many requests" },
      { status: 429 },
    );

    jest.mocked(getIpRateLimitResponse).mockReturnValueOnce(rateLimited);

    const response = await Get(
      new NextRequest(`http://localhost/api/crates/public/${PUBLIC_CRATE_ID}`),
      { params: Promise.resolve({ id: PUBLIC_CRATE_ID }) },
    );

    expect(response.status).toBe(429);
    expect(mockFindPublicCrateById).not.toHaveBeenCalled();
  });

  it("returns 404 when the crate is private or missing", async () => {
    mockFindPublicCrateById.mockResolvedValue(null);

    const response = await Get(
      new NextRequest(`http://localhost/api/crates/public/${PUBLIC_CRATE_ID}`),
      { params: Promise.resolve({ id: PUBLIC_CRATE_ID }) },
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Crate not found or is private",
    });
  });

  it("returns public crate payload with cache headers and release snapshots", async () => {
    const release = releaseFactory.build({
      instance_id: "release-99",
      rating: 5,
      notes: [{ field_id: 1, value: "private" }],
    });
    mockFindPublicCrateById.mockResolvedValue(publicCrateRow);
    dbMock.countRows.mockResolvedValue(1);
    mockFindCrateReleasesForLayout.mockResolvedValue([
      { release_data: release },
      { release_data: { instance_id: "skip-me" } },
    ] as Awaited<ReturnType<typeof mockFindCrateReleasesForLayout>>);

    const response = await Get(
      new NextRequest(`http://localhost/api/crates/public/${PUBLIC_CRATE_ID}`),
      { params: Promise.resolve({ id: PUBLIC_CRATE_ID }) },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=300, stale-while-revalidate=600",
    );
    expect(mockFindCrateReleasesForLayout).toHaveBeenCalledWith({
      where: { userId: OWNER_USER_ID, crateId: PUBLIC_CRATE_ID },
      skip: 0,
      take: 50,
    });
    const body = await response.json();
    expect(body.crate).toMatchObject({
      id: PUBLIC_CRATE_ID,
      name: "Public Crate",
      username: "public-user",
      is_default: true,
      private: false,
    });
    expect(body.releases).toHaveLength(1);
    expect(body.releases[0].instance_id).toBe("release-99");
    expect(body.releases[0]).not.toHaveProperty("rating");
    expect(body.pagination).toEqual({
      page: 1,
      pageSize: 50,
      total: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });

  it("when all=true, returns a single page capped at CRATE_DETAIL_ALL_MAX", async () => {
    mockFindPublicCrateById.mockResolvedValue(publicCrateRow);
    dbMock.countRows.mockResolvedValue(42);

    const response = await Get(
      new NextRequest(
        `http://localhost/api/crates/public/${PUBLIC_CRATE_ID}?all=true`,
      ),
      { params: Promise.resolve({ id: PUBLIC_CRATE_ID }) },
    );

    expect(response.status).toBe(200);
    expect(mockFindCrateReleasesForLayout).toHaveBeenCalledWith({
      where: { userId: OWNER_USER_ID, crateId: PUBLIC_CRATE_ID },
      skip: 0,
      take: CRATE_DETAIL_ALL_MAX,
    });
    const body = await response.json();
    expect(body.pagination).toEqual({
      page: 1,
      pageSize: 42,
      total: 42,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });

  it("paginates releases when page and pageSize are set", async () => {
    mockFindPublicCrateById.mockResolvedValue(publicCrateRow);
    dbMock.countRows.mockResolvedValue(250);

    const response = await Get(
      new NextRequest(
        `http://localhost/api/crates/public/${PUBLIC_CRATE_ID}?page=2&pageSize=100`,
      ),
      { params: Promise.resolve({ id: PUBLIC_CRATE_ID }) },
    );

    expect(response.status).toBe(200);
    expect(mockFindCrateReleasesForLayout).toHaveBeenCalledWith({
      where: { userId: OWNER_USER_ID, crateId: PUBLIC_CRATE_ID },
      skip: 100,
      take: 100,
    });
    const body = await response.json();
    expect(body.pagination).toEqual({
      page: 2,
      pageSize: 100,
      total: 250,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  it("backfills crate username from the owner Users row when missing", async () => {
    mockFindPublicCrateById.mockResolvedValue({
      ...publicCrateRow,
      username: null,
    });
    mockUsersFirst.mockResolvedValue({
      username: "stored-owner",
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    const response = await Get(
      new NextRequest(`http://localhost/api/crates/public/${PUBLIC_CRATE_ID}`),
      { params: Promise.resolve({ id: PUBLIC_CRATE_ID }) },
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.crate.username).toBe("stored-owner");
    expect(mockCratesUpdate).not.toHaveBeenCalled();
  });

  it("when the signed-in viewer owns the crate, persists username from the session", async () => {
    mockFindPublicCrateById.mockResolvedValue({
      ...publicCrateRow,
      username: null,
    });
    mockGetOptionalVerifiedUser.mockResolvedValue({
      userId: OWNER_USER_ID,
      username: "session-owner",
    });
    mockCratesUpdate.mockResolvedValue(null);

    const response = await Get(
      new NextRequest(`http://localhost/api/crates/public/${PUBLIC_CRATE_ID}`),
      { params: Promise.resolve({ id: PUBLIC_CRATE_ID }) },
    );

    expect(response.status).toBe(200);
    expect(mockCratesUpdate).toHaveBeenCalledWith({
      username: "session-owner",
    });
    const body = await response.json();
    expect(body.crate.username).toBe("session-owner");
  });

  it("maps unexpected failures through logSanitizedApiRouteFailure", async () => {
    const failure = new Error("database unavailable");
    mockFindPublicCrateById.mockRejectedValue(failure);
    mockLogSanitizedApiRouteFailure.mockReturnValue({
      message: "Service unavailable",
      status: 503,
    });

    const response = await Get(
      new NextRequest(`http://localhost/api/crates/public/${PUBLIC_CRATE_ID}`),
      { params: Promise.resolve({ id: PUBLIC_CRATE_ID }) },
    );

    expect(mockLogSanitizedApiRouteFailure).toHaveBeenCalledWith(
      "/api/crates/public/[id]",
      failure,
      "Error fetching public crate:",
    );
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "Service unavailable",
    });
  });
});
