import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { PageFooterStatsClient } from "src/components/Page/PageFooterStats.client";
import type { PublicCommunityStats } from "src/types/public-stats.types";
import { render, screen, waitFor } from "test-utils";

const sampleStats: PublicCommunityStats = {
  totalCollectors: 56,
  totalCrates: 128,
  totalPublicCrates: 12,
  totalPlaylists: 34,
  totalPublicPlaylists: 5,
  totalReleases: 4_200,
  totalTracksSaved: 89,
  totalTrackPlays: 1_234,
};

describe("PageFooterStatsClient", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it("when the public stats API succeeds, renders community totals", async () => {
    global.fetch = jest.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json: async () => sampleStats,
    } as Response);

    render(<PageFooterStatsClient />);

    await waitFor(() => {
      expect(screen.getByTestId("fmdPageFooterFun")).toBeInTheDocument();
    });
    expect(screen.getByText("128")).toBeInTheDocument();
    expect(screen.getByText("Crates created")).toBeInTheDocument();
  });

  it("when the public stats API fails, renders nothing", async () => {
    global.fetch = jest.fn<typeof fetch>().mockResolvedValue({
      ok: false,
    } as Response);

    render(<PageFooterStatsClient />);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith("/api/public/community-stats");
    });
    expect(screen.queryByTestId("fmdPageFooterFun")).not.toBeInTheDocument();
  });
});
