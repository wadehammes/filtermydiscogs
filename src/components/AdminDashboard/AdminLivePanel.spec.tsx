import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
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

  it("when pulse is missing and not loading, renders nothing", () => {
    const { container } = po.renderAdminLivePanel({
      isLoading: false,
    });

    expect(container).toBeEmptyDOMElement();
  });

  it("when pulse is still loading, shows a loading message", () => {
    po.renderAdminLivePanel({ isLoading: true });

    expect(screen.getByText("Loading live metrics…")).toBeInTheDocument();
  });

  it("when pulse fails before data arrives, shows the error message", () => {
    po.renderAdminLivePanel({
      error: new Error("pulse unavailable"),
      isLoading: false,
    });

    expect(screen.getByText("pulse unavailable")).toBeInTheDocument();
  });

  it("when pulse has no events, shows the empty feed copy", () => {
    po.renderAdminLivePanel({
      pulse: adminPulseFactory.build({ events: [] }),
      isLoading: false,
    });

    expect(screen.getByText("No recent events yet.")).toBeInTheDocument();
  });

  it("when an event occurred five minutes ago, shows relative time in the feed", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-06-15T12:05:00.000Z"));

    po.renderAdminLivePanel({
      isLoading: false,
      pulse: adminPulseFactory.build({
        events: [
          {
            id: "opened:1:2026-06-15T12:00:00.000Z",
            kind: "opened_app",
            occurredAt: "2026-06-15T12:00:00.000Z",
            username: "djwade",
            userId: 1,
          },
        ],
      }),
    });

    expect(screen.getByText("5m ago")).toBeInTheDocument();
    expect(screen.getByText("Opened app")).toBeInTheDocument();
  });

  afterEach(() => {
    jest.useRealTimers();
  });
});
