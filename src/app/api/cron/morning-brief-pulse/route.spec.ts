import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { morningBriefPulseFactory } from "src/tests/factories/MorningBriefPulse.factory";

jest.mock("src/lib/cron-auth", () => ({
  verifyCronSecretFromRequest: jest.fn(),
}));

jest.mock("src/lib/admin-helpers", () => ({
  verifyAdminFromRequest: jest.fn(),
}));

jest.mock("src/lib/morning-brief-pulse.server", () => ({
  fetchMorningBriefPulse: jest.fn(),
}));

type RouteModule = typeof import("src/app/api/cron/morning-brief-pulse/route");
type CronAuthModule = typeof import("src/lib/cron-auth");
type AdminHelpersModule = typeof import("src/lib/admin-helpers");
type PulseModule = typeof import("src/lib/morning-brief-pulse.server");

let Get: RouteModule["GET"];
let mockVerifyCronSecretFromRequest: jest.MockedFunction<
  CronAuthModule["verifyCronSecretFromRequest"]
>;
let mockVerifyAdminFromRequest: jest.MockedFunction<
  AdminHelpersModule["verifyAdminFromRequest"]
>;
let mockFetchMorningBriefPulse: jest.MockedFunction<
  PulseModule["fetchMorningBriefPulse"]
>;

const pulsePayload = morningBriefPulseFactory.build();

beforeAll(async () => {
  const [routeModule, cronAuth, adminHelpers, pulse] = await Promise.all([
    import("src/app/api/cron/morning-brief-pulse/route"),
    import("src/lib/cron-auth"),
    import("src/lib/admin-helpers"),
    import("src/lib/morning-brief-pulse.server"),
  ]);

  Get = routeModule.GET;
  mockVerifyCronSecretFromRequest = jest.mocked(
    cronAuth.verifyCronSecretFromRequest,
  );
  mockVerifyAdminFromRequest = jest.mocked(adminHelpers.verifyAdminFromRequest);
  mockFetchMorningBriefPulse = jest.mocked(pulse.fetchMorningBriefPulse);
});

describe("GET /api/cron/morning-brief-pulse", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockVerifyCronSecretFromRequest.mockReturnValue(false);
    mockVerifyAdminFromRequest.mockResolvedValue(false);
  });

  it("returns pulse JSON when cron secret verifies", async () => {
    mockVerifyCronSecretFromRequest.mockReturnValue(true);
    mockFetchMorningBriefPulse.mockResolvedValue(pulsePayload);

    const response = await Get(
      new NextRequest("http://localhost/api/cron/morning-brief-pulse", {
        headers: { authorization: "Bearer cron" },
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(pulsePayload);
    expect(mockVerifyAdminFromRequest).not.toHaveBeenCalled();
    expect(response.headers.get("Cache-Control")).toContain("no-store");
  });

  it("returns pulse JSON when admin session verifies", async () => {
    mockVerifyAdminFromRequest.mockResolvedValue(true);
    mockFetchMorningBriefPulse.mockResolvedValue(pulsePayload);

    const response = await Get(
      new NextRequest("http://localhost/api/cron/morning-brief-pulse"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(pulsePayload);
  });

  it("returns 403 when neither cron nor admin auth succeeds", async () => {
    const response = await Get(
      new NextRequest("http://localhost/api/cron/morning-brief-pulse"),
    );

    expect(response.status).toBe(403);
    expect(mockFetchMorningBriefPulse).not.toHaveBeenCalled();
  });

  it("when bearer cron auth fails, does not call admin verification", async () => {
    const response = await Get(
      new NextRequest("http://localhost/api/cron/morning-brief-pulse", {
        headers: { authorization: "Bearer wrong" },
      }),
    );

    expect(response.status).toBe(403);
    expect(mockVerifyAdminFromRequest).not.toHaveBeenCalled();
    expect(mockFetchMorningBriefPulse).not.toHaveBeenCalled();
  });

  it("when pulse fetch throws, returns sanitized error response", async () => {
    mockVerifyCronSecretFromRequest.mockReturnValue(true);
    mockFetchMorningBriefPulse.mockRejectedValue(new Error("db down"));

    const response = await Get(
      new NextRequest("http://localhost/api/cron/morning-brief-pulse", {
        headers: { authorization: "Bearer cron" },
      }),
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({ error: expect.any(String) }),
    );
  });
});
