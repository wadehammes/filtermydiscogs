import { describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { ReleaseTracklist } from "src/components/ReleaseTracklist/ReleaseTracklist.component";
import { artistFactory } from "src/tests/factories/Artist.factory";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import type { DiscogsTrack } from "src/types";
import { formatTrackPositionTitle } from "src/utils/userTrack";
import { render, screen, waitFor, within } from "test-utils";

const releaseArtistNames = "Rick Astley";

const openTrackActionsMenu = async (
  user: ReturnType<typeof userEvent.setup>,
  accessibleTrackLabel: string,
) => {
  const actionsTrigger = screen.getByRole("button", {
    name: `Actions for ${accessibleTrackLabel}`,
  });
  const row = actionsTrigger.closest("li");
  expect(row).not.toBeNull();
  await user.hover(row as HTMLElement);
  await user.click(actionsTrigger);
  await waitFor(() => {
    expect(
      screen.getByTestId("fmdReleaseTrackRowMenuPanel"),
    ).toBeInTheDocument();
  });
};

const tracks: DiscogsTrack[] = [
  discogsTrackFactory.build({
    position: "A",
    title: "Never Gonna Give You Up",
    duration: "3:32",
    type_: "track",
  }),
  discogsTrackFactory.build({
    position: "B",
    title: "Never Gonna Give You Up (Instrumental)",
    duration: "3:30",
    type_: "track",
  }),
];

const trackATitle = "Never Gonna Give You Up";
const trackBTitle = "Never Gonna Give You Up (Instrumental)";
const trackALabel = formatTrackPositionTitle("A", trackATitle);
const trackBLabel = formatTrackPositionTitle("B", trackBTitle);

describe("ReleaseTracklist", () => {
  it("renders tracks and calls onTrackSelect when a row is clicked", async () => {
    const user = userEvent.setup();
    const onTrackSelect = jest.fn();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition="A"
        onTrackSelect={onTrackSelect}
      />,
    );

    expect(screen.getByTestId("fmdReleaseTracklist")).toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.getByText(trackATitle)).toBeInTheDocument();
    const trackBRow = screen.getByText(trackBTitle).closest("li");
    expect(trackBRow).not.toBeNull();
    const trackBPlayButton = within(trackBRow as HTMLElement).getByRole(
      "button",
    );
    expect(trackBPlayButton).toBeInTheDocument();

    await user.click(trackBPlayButton);

    expect(onTrackSelect).toHaveBeenCalledWith("B");
  });

  it("shows the track actions menu on static rows when YouTube override is enabled", async () => {
    const user = userEvent.setup();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onEditTrackYoutube={() => undefined}
      />,
    );

    await openTrackActionsMenu(user, trackALabel);

    expect(
      screen.getByRole("menuitem", { name: "Add YouTube URL" }),
    ).toBeInTheDocument();
  });

  it("renders static track rows when playback is unavailable", async () => {
    const user = userEvent.setup();
    const onTrackSelect = jest.fn();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition="A"
      />,
    );

    expect(screen.getByText(trackBTitle)).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: trackBTitle,
      }),
    ).toBeNull();

    await user.click(screen.getByText(trackBTitle));

    expect(onTrackSelect).not.toHaveBeenCalled();
  });

  it("shows a playing indicator on the active track when playback is in progress", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition="A"
        showPlayingIndicatorOnActiveTrack
        onTrackSelect={() => undefined}
        onActiveTrackToggle={() => undefined}
      />,
    );

    expect(screen.getByTestId("fmdPlayingIndicator")).toHaveAttribute(
      "data-playback-state",
      "playing",
    );
  });

  it("shows a pause indicator when playback is paused on the active track", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition="A"
        showPlayingIndicatorOnActiveTrack
        isPlaybackPaused
        onTrackSelect={() => undefined}
        onActiveTrackToggle={() => undefined}
      />,
    );

    expect(screen.getByTestId("fmdPlayingIndicator")).toHaveAttribute(
      "data-playback-state",
      "paused",
    );
  });

  it("calls onActiveTrackToggle when the dock track row is clicked", async () => {
    const user = userEvent.setup();
    const onTrackSelect = jest.fn();
    const onActiveTrackToggle = jest.fn();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition="A"
        showPlayingIndicatorOnActiveTrack
        onTrackSelect={onTrackSelect}
        onActiveTrackToggle={onActiveTrackToggle}
      />,
    );

    const activeTrackButton = screen
      .getByTestId("fmdPlayingIndicator")
      .closest("button");
    expect(activeTrackButton).not.toBeNull();
    await user.click(activeTrackButton as HTMLButtonElement);

    expect(onActiveTrackToggle).toHaveBeenCalledTimes(1);
    expect(onTrackSelect).not.toHaveBeenCalled();
  });

  it("does not show a playing indicator when playback is not active", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition="A"
        onTrackSelect={() => undefined}
      />,
    );

    expect(screen.queryByTestId("fmdPlayingIndicator")).toBeNull();
  });

  it("shows per-track credits on Various Artists releases", () => {
    render(
      <ReleaseTracklist
        tracks={[
          discogsTrackFactory.build({
            position: "A1",
            title: "First Song",
            type_: "track",
            artists: [artistFactory.build({ name: "Guest Artist" })],
            extraartists: [],
          }),
        ]}
        releaseArtistNames="Various"
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
      />,
    );

    expect(screen.getByText("Guest Artist")).toBeInTheDocument();
  });

  it("renders empty message when there are no tracks", () => {
    render(
      <ReleaseTracklist
        tracks={[]}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
      />,
    );

    expect(screen.getByTestId("fmdReleaseTracklistEmpty")).toBeInTheDocument();
  });

  it("calls onTrackQueue when the add-to-queue control is clicked", async () => {
    const user = userEvent.setup();
    const onTrackQueue = jest.fn();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
        onTrackQueue={onTrackQueue}
      />,
    );

    await openTrackActionsMenu(user, trackBLabel);
    await user.click(screen.getByRole("menuitem", { name: "Add to queue" }));

    expect(onTrackQueue).toHaveBeenCalledWith("B");
  });

  it("calls onTrackUnqueue when the queued control is clicked", async () => {
    const user = userEvent.setup();
    const onTrackUnqueue = jest.fn();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onTrackUnqueue={onTrackUnqueue}
        isTrackQueued={(position) => position === "A"}
        isTrackUnqueueable={(position) => position === "A"}
      />,
    );

    await openTrackActionsMenu(user, trackALabel);
    await user.click(
      screen.getByRole("menuitem", { name: "Remove from queue" }),
    );

    expect(onTrackUnqueue).toHaveBeenCalledWith("A");
  });

  it("shows a queue status icon on queued rows without opening the menu", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onTrackUnqueue={() => undefined}
        isTrackQueued={(position) => position === "A"}
        isTrackUnqueueable={(position) => position === "A"}
      />,
    );

    expect(
      screen.getByTestId("fmdReleaseTrackQueueStatus"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdReleaseTrackQueueRemoveIcon"),
    ).toBeInTheDocument();
  });

  it("shows a check queue status when queued but not removable from up next", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition="A"
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onTrackUnqueue={() => undefined}
        isTrackQueued={(position) => position === "A"}
        isTrackUnqueueable={() => false}
      />,
    );

    expect(
      screen.getByTestId("fmdReleaseTrackQueueCheckIcon"),
    ).toBeInTheDocument();
  });

  it("when a track is queued with the row menu, layers the queue check above the menu trigger at rest", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        isTrackQueued={(position) => position === "A"}
        isTrackUnqueueable={() => false}
      />,
    );

    const row = screen.getByText(trackATitle).closest("li");
    expect(row).toHaveAttribute("data-track-queued-at-rest", "");
    expect(
      screen.getByTestId("fmdReleaseTrackQueueCheckIcon"),
    ).toBeInTheDocument();
    expect(
      row?.querySelector('[data-testid="fmdReleaseTrackRowMenuTrigger"]'),
    ).not.toBeNull();
  });

  it("shows Remove from queue in the menu when queued and onTrackUnqueue is set", async () => {
    const user = userEvent.setup();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onTrackUnqueue={() => undefined}
        isTrackQueued={(position) => position === "A"}
        isTrackUnqueueable={(position) => position === "A"}
      />,
    );

    await openTrackActionsMenu(user, trackALabel);

    expect(
      screen.getByRole("menuitem", { name: "Remove from queue" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: "In queue" }),
    ).not.toBeInTheDocument();
  });

  it("shows add to queue on the active row when it is not in up next", async () => {
    const user = userEvent.setup();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition="A"
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onTrackUnqueue={() => undefined}
        isTrackQueued={(position) => position === "A"}
        isTrackUnqueueable={() => false}
      />,
    );

    await openTrackActionsMenu(user, trackALabel);

    expect(
      screen.queryByRole("menuitem", { name: "Remove from queue" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Add to queue" }),
    ).not.toHaveAttribute("aria-disabled", "true");
  });

  it("when alwaysShowTrackRowMenu is set, every row has an actions menu trigger", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        alwaysShowTrackRowMenu
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onEditTrackYoutube={() => undefined}
      />,
    );

    expect(screen.getAllByTestId("fmdReleaseTrackRowMenuTrigger")).toHaveLength(
      tracks.length,
    );
  });

  it("when alwaysShowTrackRowMenu is set, shows the minus queue indicator on removable queued rows", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition="A"
        alwaysShowTrackRowMenu
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onTrackUnqueue={() => undefined}
        isTrackQueued={(position) => position === "A"}
        isTrackUnqueueable={(position) => position === "A"}
        onEditTrackYoutube={() => undefined}
      />,
    );

    expect(
      screen.getByTestId("fmdReleaseTrackQueueRemoveIcon"),
    ).toBeInTheDocument();
    expect(screen.getByText(trackATitle).closest("li")).toHaveAttribute(
      "data-track-queued-at-rest",
      "",
    );
  });

  it("when a queued row is hovered, opens the actions menu from the menu trigger", async () => {
    const user = userEvent.setup();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        isTrackQueued={(position) => position === "A"}
        isTrackUnqueueable={() => false}
      />,
    );

    await openTrackActionsMenu(user, trackALabel);

    expect(screen.getByRole("menuitem", { name: "In queue" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("shows View on YouTube when getTrackYoutubeVideoId resolves an id", async () => {
    const user = userEvent.setup();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onEditTrackYoutube={() => undefined}
        getTrackYoutubeVideoId={(position) =>
          position === "A" ? "dQw4w9WgXcQ" : null
        }
      />,
    );

    await openTrackActionsMenu(user, trackALabel);

    expect(
      screen.getByRole("menuitem", { name: "View on YouTube" }),
    ).toHaveAttribute("href", "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  });

  it("shows the row menu on non-playable rows when alwaysShowTrackRowMenu is set", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        isTrackPlayable={() => false}
        reserveQueueColumn
        alwaysShowTrackRowMenu
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onEditTrackYoutube={() => undefined}
      />,
    );

    expect(screen.queryByTestId("fmdReleaseTrackQueueIdleIcon")).toBeNull();
    expect(screen.getAllByTestId("fmdReleaseTrackRowMenuTrigger")).toHaveLength(
      tracks.length,
    );
  });

  it("when a row has a user YouTube override, shows the row menu trigger instead of the idle queue icon", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        isTrackPlayable={() => false}
        reserveQueueColumn
        onTrackSelect={() => undefined}
        onEditTrackYoutube={() => undefined}
        hasUserYoutubeOverride={(position) => position === "A"}
      />,
    );

    expect(screen.queryByTestId("fmdReleaseTrackQueueIdleIcon")).toBeNull();
    expect(screen.getAllByTestId("fmdReleaseTrackRowMenuTrigger")).toHaveLength(
      tracks.length,
    );
  });

  it("when the row menu is available, shows the actions trigger instead of the decorative idle queue icon", () => {
    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        isTrackQueued={() => false}
      />,
    );

    expect(screen.queryByTestId("fmdReleaseTrackQueueIdleIcon")).toBeNull();
    expect(screen.getAllByTestId("fmdReleaseTrackRowMenuTrigger")).toHaveLength(
      tracks.length,
    );
  });

  it("shows In queue in the menu when the track is already queued", async () => {
    const user = userEvent.setup();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        isTrackQueued={(position) => position === "A"}
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
      />,
    );

    await openTrackActionsMenu(user, trackALabel);

    expect(screen.getByRole("menuitem", { name: "In queue" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("shows Use different video on playable rows that rely on a Discogs embed", async () => {
    const user = userEvent.setup();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        isTrackPlayable={() => true}
        onEditTrackYoutube={() => undefined}
        hasUserYoutubeOverride={() => false}
      />,
    );

    await openTrackActionsMenu(user, trackALabel);

    expect(
      screen.getByRole("menuitem", { name: "Use different video" }),
    ).toBeInTheDocument();
  });

  it("opens the YouTube override flow from the track menu", async () => {
    const user = userEvent.setup();
    const onEditTrackYoutube = jest.fn();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        isTrackPlayable={() => false}
        reserveQueueColumn
        onTrackSelect={() => undefined}
        onEditTrackYoutube={onEditTrackYoutube}
        hasUserYoutubeOverride={() => false}
      />,
    );

    await openTrackActionsMenu(user, trackALabel);
    await user.click(screen.getByRole("menuitem", { name: "Add YouTube URL" }));

    expect(onEditTrackYoutube).toHaveBeenCalledWith("A");
  });

  it("renders an add-all menu and calls onAddAllToQueue from the Queue item", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onAddAllToQueue = jest.fn();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onAddAllToQueue={onAddAllToQueue}
      />,
    );

    const addAllButton = screen.getByTestId("fmdReleaseTracklistAddAllButton");

    expect(addAllButton).toHaveTextContent("Add all to…");
    expect(addAllButton).toBeEnabled();

    await user.click(addAllButton);
    await waitFor(() => {
      expect(
        screen.getByTestId("fmdReleaseTracklistAddAllMenuPanel"),
      ).toBeInTheDocument();
    });
    await user.click(screen.getByRole("menuitem", { name: "Queue" }));

    expect(onAddAllToQueue).toHaveBeenCalledTimes(1);
  });

  it("renders remove-all toolbar when every playable track is queued", async () => {
    const user = userEvent.setup();
    const onRemoveAllFromQueue = jest.fn();

    render(
      <ReleaseTracklist
        tracks={tracks}
        releaseArtistNames={releaseArtistNames}
        activeTrackPosition={null}
        onTrackSelect={() => undefined}
        onTrackQueue={() => undefined}
        onAddAllToQueue={() => undefined}
        onRemoveAllFromQueue={onRemoveAllFromQueue}
        allPlayableTracksQueued
      />,
    );

    const removeAllButton = screen.getByTestId(
      "fmdReleaseTracklistRemoveAllButton",
    );

    expect(removeAllButton).toHaveTextContent("Remove all from queue");
    expect(removeAllButton).toBeEnabled();
    expect(
      screen.queryByTestId("fmdReleaseTracklistAddAllButton"),
    ).not.toBeInTheDocument();

    await user.click(removeAllButton);

    expect(onRemoveAllFromQueue).toHaveBeenCalledTimes(1);
  });
});
