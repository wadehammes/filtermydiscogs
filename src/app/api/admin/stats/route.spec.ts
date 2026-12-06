import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { adminStatsFactory } from "src/tests/factories/AdminStats.factory";

jest.mock("src/lib/admin-helpers", () => ({
  verifyAdminFromRequest: jest.fn(),
}));

jest.mock("src/lib/admin-stats.server", () => ({
  getAdminStats: jest.fn(),
}));

type RouteModule = typeof import("src/app/api/admin/stats/route");
type AdminHelpersModule = typeof import("src/lib/admin-helpers");
type AdminStatsModule = typeof import("src/lib/admin-stats.server");

let Get: RouteModule["GET"];
let mockVerifyAdminFromRequest: jest.MockedFunction<
  AdminHelpersModule["verifyAdminFromRequest"]
>;
let mockGetAdminStats: jest.MockedFunction<AdminStatsModule["getAdminStats"]>;

const statsPayload = adminStatsFactory.routeDefaults();

beforeAll(async () => {
  const [routeModule, adminHelpers, adminStats] = await Promise.all([
    import("src/app/api/admin/stats/route"),
    import("src/lib/admin-helpers"),
    import("src/lib/admin-stats.server"),
  ]);

  Get = routeModule.GET;
  mockVerifyAdminFromRequest = jest.mocked(adminHelpers.verifyAdminFromRequest);
  mockGetAdminStats = jest.mocked(adminStats.getAdminStats);
});

describe("GET /api/admin/stats", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
  });

  it("returns admin stats for admin users", async () => {
    mockVerifyAdminFromRequest.mockResolvedValue(true);
    mockGetAdminStats.mockResolvedValue(statsPayload);

    const response = await Get(
      new NextRequest("http://localhost/api/admin/stats"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(statsPayload);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(mockGetAdminStats).toHaveBeenCalled();
  });

  it("returns 403 for non-admin users", async () => {
    mockVerifyAdminFromRequest.mockResolvedValue(false);

    const response = await Get(
      new NextRequest("http://localhost/api/admin/stats"),
    );

    expect(response.status).toBe(403);
    expect(mockGetAdminStats).not.toHaveBeenCalled();
  });
});
