import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { PageFooterStatsClient } from "src/components/Page/PageFooterStats.client";
import { publicCommunityStatsFactory } from "src/tests/factories/PublicCommunityStats.factory";
import { render, screen, waitFor } from "test-utils";

const sampleStats = publicCommunityStatsFactory.build({
  totalCrates: 10,
  totalPublicPlaylists: 5,
});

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
    expect(screen.getByText("10")).toBeInTheDocument();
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
