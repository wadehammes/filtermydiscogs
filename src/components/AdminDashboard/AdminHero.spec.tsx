import { describe, expect, it } from "@jest/globals";
import { within } from "@testing-library/react";
import { AdminHero } from "src/components/AdminDashboard/AdminHero.component";
import { adminStatsFactory } from "src/tests/factories/AdminStats.factory";
import { render, screen } from "test-utils";

describe("AdminHero", () => {
  it("when live windows are still loading, shows placeholders instead of zero counts", () => {
    render(
      <AdminHero
        isLiveWindowsLoading
        liveWindows={null}
        overview={adminStatsFactory.build().overview}
      />,
    );

    const aside = screen.getByLabelText("Live platform snapshot");
    expect(aside).toHaveTextContent("Online now");
    expect(aside.textContent).not.toMatch(/Online now\s+0/);
    expect(within(aside).getAllByText("—")).toHaveLength(4);
  });

  it("when live windows are ready, shows pulse counts", () => {
    render(
      <AdminHero
        isLiveWindowsLoading={false}
        liveWindows={{
          onlineNow: 4,
          openedToday: 9,
          signupsToday: 1,
          newCratesToday: 0,
          playbackUsersLastHour: 2,
        }}
        overview={adminStatsFactory.build().overview}
      />,
    );

    expect(screen.getByLabelText("Live platform snapshot")).toHaveTextContent(
      "4",
    );
  });
});
