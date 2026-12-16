import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { adminPulseFactory } from "src/tests/factories/AdminPulse.factory";

jest.mock("src/lib/admin-helpers", () => ({
  verifyAdminFromRequest: jest.fn(),
}));

jest.mock("src/lib/admin-pulse.server", () => ({
  getAdminPulse: jest.fn(),
}));

type RouteModule = typeof import("src/app/api/admin/pulse/route");
type AdminHelpersModule = typeof import("src/lib/admin-helpers");
type AdminPulseModule = typeof import("src/lib/admin-pulse.server");

let Get: RouteModule["GET"];
let mockVerifyAdminFromRequest: jest.MockedFunction<
  AdminHelpersModule["verifyAdminFromRequest"]
>;
let mockGetAdminPulse: jest.MockedFunction<AdminPulseModule["getAdminPulse"]>;

const pulsePayload = adminPulseFactory.build();

beforeAll(async () => {
  const [routeModule, adminHelpers, adminPulse] = await Promise.all([
    import("src/app/api/admin/pulse/route"),
    import("src/lib/admin-helpers"),
    import("src/lib/admin-pulse.server"),
  ]);

  Get = routeModule.GET;
  mockVerifyAdminFromRequest = jest.mocked(adminHelpers.verifyAdminFromRequest);
  mockGetAdminPulse = jest.mocked(adminPulse.getAdminPulse);
});

describe("GET /api/admin/pulse", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
  });

  it("returns admin pulse for admin users", async () => {
    mockVerifyAdminFromRequest.mockResolvedValue(true);
    mockGetAdminPulse.mockResolvedValue(pulsePayload);

    const response = await Get(
      new NextRequest("http://localhost/api/admin/pulse"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(pulsePayload);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(mockGetAdminPulse).toHaveBeenCalled();
  });

  it("returns 403 for non-admin users", async () => {
    mockVerifyAdminFromRequest.mockResolvedValue(false);

    const response = await Get(
      new NextRequest("http://localhost/api/admin/pulse"),
    );

    expect(response.status).toBe(403);
    expect(mockGetAdminPulse).not.toHaveBeenCalled();
  });

  it("returns 500 when getAdminPulse throws", async () => {
    mockVerifyAdminFromRequest.mockResolvedValue(true);
    mockGetAdminPulse.mockRejectedValue(new Error("database unavailable"));

    const response = await Get(
      new NextRequest("http://localhost/api/admin/pulse"),
    );

    expect(response.status).toBe(500);
  });
});
