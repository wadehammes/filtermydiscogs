import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/admin-helpers", () => ({
  verifyAdminFromRequest: jest.fn(),
}));

jest.mock("src/lib/db-audit", () => ({
  getAuditStats: jest.fn(() => ({
    totalOperations: 1,
    byAction: { create: 1 },
    byModel: { Crates: 1 },
    recentOperations: [],
  })),
}));

jest.mock("src/lib/db-middleware", () => ({
  getQueryStats: jest.fn(() => ({
    totalQueries: 2,
    averageDuration: 3,
    slowQueries: 0,
    slowQueryPercentage: 0,
  })),
  getQueryPatterns: jest.fn(() => [{ pattern: "Crates.count", count: 1 }]),
}));

type RouteModule = typeof import("src/app/api/crates/health/route");
type AdminHelpersModule = typeof import("src/lib/admin-helpers");

let Get: RouteModule["GET"];
let mockVerifyAdminFromRequest: jest.MockedFunction<
  AdminHelpersModule["verifyAdminFromRequest"]
>;

const mockQueryRawRows = dbMock.queryRawRows as jest.MockedFunction<
  (plan?: unknown) => Promise<Array<{ test: number }>>
>;
const mockCountRows = dbMock.countRows;
const mockGetPoolMetrics = dbMock.getPoolMetrics as jest.MockedFunction<
  () => {
    totalCount: number;
    idleCount: number;
    waitingCount: number;
  } | null
>;

const originalDatabaseUrl = process.env.DATABASE_URL;
const originalDiagnostics = process.env.DB_ENABLE_DIAGNOSTICS;

const createRequest = () =>
  new NextRequest("http://localhost/api/crates/health");

beforeAll(async () => {
  const [routeModule, adminHelpers] = await Promise.all([
    import("src/app/api/crates/health/route"),
    import("src/lib/admin-helpers"),
  ]);

  Get = routeModule.GET;
  mockVerifyAdminFromRequest = jest.mocked(adminHelpers.verifyAdminFromRequest);
});

describe("GET /api/crates/health", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.DATABASE_URL =
      "postgresql://user:secret-pass@db.example.test:5432/app";
    Reflect.deleteProperty(process.env, "DB_ENABLE_DIAGNOSTICS");
    mockVerifyAdminFromRequest.mockResolvedValue(true);
    mockQueryRawRows.mockResolvedValue([{ test: 1 }]);
    mockCountRows.mockResolvedValue(4);
    mockGetPoolMetrics.mockReturnValue({
      totalCount: 2,
      idleCount: 1,
      waitingCount: 0,
    });
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
  });

  afterEach(() => {
    if (originalDatabaseUrl === undefined) {
      Reflect.deleteProperty(process.env, "DATABASE_URL");
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }

    if (originalDiagnostics === undefined) {
      Reflect.deleteProperty(process.env, "DB_ENABLE_DIAGNOSTICS");
    } else {
      process.env.DB_ENABLE_DIAGNOSTICS = originalDiagnostics;
    }

    jest.restoreAllMocks();
  });

  it("returns 403 for non-admin users", async () => {
    mockVerifyAdminFromRequest.mockResolvedValue(false);

    const response = await Get(createRequest());

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({ error: "Forbidden" });
    expect(mockQueryRawRows).not.toHaveBeenCalled();
    expect(mockCountRows).not.toHaveBeenCalled();
  });

  it("returns connection diagnostics and crate count for admins", async () => {
    const response = await Get(createRequest());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      environment: "test",
      hasDatabaseUrl: true,
      databaseHost: "db.example.test",
      prismaClientStatus: "connected",
      databaseQuery: "success",
      testQueryResult: [{ test: 1 }],
      crateTableAccessible: true,
      crateCount: 4,
      poolMetrics: { totalCount: 2, idleCount: 1, waitingCount: 0 },
      queryStats: {
        totalQueries: 2,
        averageDuration: 3,
        slowQueries: 0,
        slowQueryPercentage: 0,
      },
    });
    expect(body).not.toHaveProperty("queryPatterns");
    expect(body).not.toHaveProperty("auditStats");
    expect(JSON.stringify(body)).not.toContain("secret-pass");
  });

  it("reports an invalid database host when DATABASE_URL cannot be parsed", async () => {
    process.env.DATABASE_URL = "not-a-url";

    const response = await Get(createRequest());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.databaseHost).toBe("invalid");
    expect(body.prismaClientStatus).toBe("connected");
  });

  it("stays connected when the crate count query fails", async () => {
    mockCountRows.mockRejectedValue(
      new Error("relation crates does not exist"),
    );

    const response = await Get(createRequest());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.prismaClientStatus).toBe("connected");
    expect(body.crateTableAccessible).toBe(false);
    expect(body.crateTableError).toBe("relation crates does not exist");
    expect(body).not.toHaveProperty("crateCount");
  });

  it("includes query patterns and audit stats when diagnostics are enabled", async () => {
    process.env.DB_ENABLE_DIAGNOSTICS = "true";

    const response = await Get(createRequest());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.queryPatterns).toEqual([{ pattern: "Crates.count", count: 1 }]);
    expect(body.auditStats).toEqual({
      totalOperations: 1,
      byAction: { create: 1 },
      byModel: { Crates: 1 },
      recentOperations: [],
    });
  });

  it("returns 500 and redacts passwords when the connectivity query fails", async () => {
    mockQueryRawRows.mockRejectedValue(
      new Error(
        "connect password=secret-pass DATABASE_URL=postgresql://user:secret-pass@db.example.test:5432/app",
      ),
    );

    const response = await Get(createRequest());
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.prismaClientStatus).toBe("error");
    expect(body.error).toContain("password=***");
    expect(body.error).toContain("DATABASE_URL=***");
    expect(body.error).not.toContain("secret-pass");
    expect(JSON.stringify(body)).not.toContain("secret-pass");
    expect(mockCountRows).not.toHaveBeenCalled();
  });
});
