import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { publicCommunityStatsFactory } from "src/tests/factories/PublicCommunityStats.factory";

jest.mock("src/lib/public-stats.server", () => ({
  getPublicCommunityStats: jest.fn(),
}));

jest.mock("src/lib/ip-rate-limit", () => ({
  getIpRateLimitResponse: jest.fn(() => null),
  PUBLIC_COMMUNITY_STATS_RATE_LIMIT_CONFIG: {},
}));

type RouteModule = typeof import("src/app/api/public/community-stats/route");
type PublicStatsModule = typeof import("src/lib/public-stats.server");

let Get: RouteModule["GET"];
let mockGetPublicCommunityStats: jest.MockedFunction<
  PublicStatsModule["getPublicCommunityStats"]
>;

const sampleStats = publicCommunityStatsFactory.build({
  totalCollectors: 4,
  totalCrates: 10,
  totalPublicCrates: 3,
  totalPlaylists: 8,
  totalPublicPlaylists: 2,
  totalReleases: 100,
  totalTracksSaved: 7,
  totalTrackPlays: 42,
});

beforeAll(async () => {
  const routeModule = await import("src/app/api/public/community-stats/route");
  Get = routeModule.GET;
});

beforeEach(async () => {
  const publicStatsModule = await import("src/lib/public-stats.server");
  mockGetPublicCommunityStats = jest.mocked(
    publicStatsModule.getPublicCommunityStats,
  );
  jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
    return new NextResponse(JSON.stringify(body), init);
  });
});

describe("GET /api/public/community-stats", () => {
  it("when stats are available, returns JSON with public cache headers", async () => {
    mockGetPublicCommunityStats.mockResolvedValue(sampleStats);

    const response = await Get(
      new NextRequest("http://localhost/api/public/community-stats"),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual(sampleStats);
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=60");
  });

  it("when stats are unavailable, returns 503", async () => {
    mockGetPublicCommunityStats.mockResolvedValue(null);

    const response = await Get(
      new NextRequest("http://localhost/api/public/community-stats"),
    );

    expect(response.status).toBe(503);
  });

  it("when the IP rate limit responds, returns that response without loading stats", async () => {
    const { getIpRateLimitResponse } = await import("src/lib/ip-rate-limit");
    const rateLimited = NextResponse.json(
      { error: "Too many requests" },
      { status: 429 },
    );

    jest.mocked(getIpRateLimitResponse).mockReturnValueOnce(rateLimited);
    mockGetPublicCommunityStats.mockClear();

    const response = await Get(
      new NextRequest("http://localhost/api/public/community-stats"),
    );

    expect(response.status).toBe(429);
    expect(mockGetPublicCommunityStats).not.toHaveBeenCalled();
  });
});
