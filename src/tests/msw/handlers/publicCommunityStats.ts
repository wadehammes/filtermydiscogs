import { HttpResponse, http } from "msw";
import { publicCommunityStatsFactory } from "src/tests/factories/PublicCommunityStats.factory";
import type { PublicCommunityStats } from "src/types/public-stats.types";

export const E2E_PUBLIC_COMMUNITY_STATS_DEFAULT =
  publicCommunityStatsFactory.build({
    totalCollectors: 12,
    totalCrates: 48,
    totalPublicCrates: 6,
    totalPlaylists: 24,
    totalPublicPlaylists: 4,
    totalReleases: 3_600,
    totalTracksSaved: 120,
    totalTrackPlays: 890,
  });

export const createDefaultPublicCommunityStatsApiHandlers = (options?: {
  stats?: PublicCommunityStats;
}) => {
  const stats = options?.stats ?? E2E_PUBLIC_COMMUNITY_STATS_DEFAULT;

  return [
    http.get("/api/public/community-stats", () => HttpResponse.json(stats)),
  ];
};
