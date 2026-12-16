import { beforeEach, describe, expect, it } from "@jest/globals";
import { AdminLivePanelPageObject } from "src/components/AdminDashboard/AdminLivePanel.po";
import { adminPulseFactory } from "src/tests/factories/AdminPulse.factory";
import { screen } from "test-utils";

let po: AdminLivePanelPageObject;

describe("AdminLivePanel", () => {
  beforeEach(() => {
    po = new AdminLivePanelPageObject();
  });

  it("when pulse includes events, shows activity labels track detail and live counts", () => {
    const pulse = adminPulseFactory.build({
      windows: {
        onlineNow: 2,
        openedToday: 5,
        signupsToday: 1,
        newCratesToday: 0,
        playbackUsersLastHour: 3,
      },
      events: [
        {
          id: "playback:1:track:2026-06-15T12:00:00.000Z",
          kind: "playback",
          occurredAt: "2026-06-15T12:00:00.000Z",
          username: "crate-digger",
          userId: 1,
          detail: "Analog Dreams · Night Shift",
        },
      ],
    });

    po.renderAdminLivePanel({ pulse, isLoading: false });

    const onlineCard = screen.getByText("Online (15m)").parentElement;
    expect(onlineCard).toHaveTextContent("2");
    expect(screen.getByText("Playback")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "crate-digger" })).toHaveAttribute(
      "href",
      expect.stringContaining("crate-digger"),
    );
    expect(screen.getByText("Analog Dreams · Night Shift")).toBeInTheDocument();
  });
});
