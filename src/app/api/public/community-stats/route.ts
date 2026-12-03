import { type NextRequest, NextResponse } from "next/server";
import {
  getIpRateLimitResponse,
  PUBLIC_COMMUNITY_STATS_RATE_LIMIT_CONFIG,
} from "src/lib/ip-rate-limit";
import { getPublicCommunityStats } from "src/lib/public-stats.server";

export const GET = async (request: NextRequest) => {
  const rateLimitResponse = getIpRateLimitResponse(
    request,
    PUBLIC_COMMUNITY_STATS_RATE_LIMIT_CONFIG,
  );

  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const stats = await getPublicCommunityStats();

  if (!stats) {
    return NextResponse.json(
      { error: "Community stats are temporarily unavailable" },
      { status: 503 },
    );
  }

  return NextResponse.json(stats, {
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
    },
  });
};
