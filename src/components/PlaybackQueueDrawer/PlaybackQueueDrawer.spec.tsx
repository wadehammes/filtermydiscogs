import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { PlaybackQueueDrawerPageObject } from "src/components/PlaybackQueueDrawer/PlaybackQueueDrawer.po";
import { SETTINGS_PLAYBACK_QUEUE_TAIL_HREF } from "src/components/Settings/settingsSections.constants";
import {
  PLAYBACK_QUEUE_EMPTY_MESSAGE_DESKTOP,
  PLAYBACK_QUEUE_TAIL_SETTINGS_LINK_LABEL,
} from "src/constants/playbackQueueEmptyCopy.constants";
import { screen, within } from "test-utils";

let po: PlaybackQueueDrawerPageObject;

describe("PlaybackQueueDrawer", () => {
  beforeEach(() => {
    po = new PlaybackQueueDrawerPageObject();
  });

  it("when the queue is empty, shows desktop empty guidance", () => {
    po.resetQueueMocks([]);
    po.renderPlaybackQueueDrawer();

    expect(screen.getByTestId(po.emptyTestId)).toHaveTextContent(
      PLAYBACK_QUEUE_EMPTY_MESSAGE_DESKTOP,
    );
  });

  it("when similar-tail autopopulate is active, shows status and settings link", () => {
    po.mockUseReleasePlaybackState.mockReturnValue({
      isQueueBuilding: false,
      isSimilarQueueLoading: false,
      queueAutopopulateSource: "similar-tail",
    });
    po.renderPlaybackQueueDrawer();

    expect(screen.getByTestId(po.buildingStatusTestId)).toHaveTextContent(
      "Similar releases",
    );
    expect(screen.getByTestId(po.buildingStatusTestId)).toHaveAttribute(
      "data-queue-autopopulate-source",
      "similar-tail",
    );
    expect(
      screen.getByRole("link", {
        name: PLAYBACK_QUEUE_TAIL_SETTINGS_LINK_LABEL,
      }),
    ).toHaveAttribute("href", SETTINGS_PLAYBACK_QUEUE_TAIL_HREF);
  });

  it("marks the queue list busy while similar tail autopopulate is loading", () => {
    po.mockUseReleasePlaybackState.mockReturnValue({
      isQueueBuilding: true,
      isSimilarQueueLoading: true,
      queueAutopopulateSource: "similar-tail",
    });
    po.renderPlaybackQueueDrawer();

    expect(screen.getByTestId(po.buildingStatusTestId)).toHaveTextContent(
      "Adding similar releases",
    );
    expect(screen.getByTestId(po.queueListTestId)).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("when a queue row is pressed, plays that index", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    po.renderPlaybackQueueDrawer();

    const list = screen.getByTestId(po.queueListTestId);
    const playRow = within(list).getByText("First").closest("button");
    expect(playRow).toBeTruthy();
    await user.click(playRow as HTMLButtonElement);

    expect(po.playQueueAtIndex).toHaveBeenCalledWith(0);
  });

  it("when remove is pressed on a row, removes that index", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    po.renderPlaybackQueueDrawer();

    await user.click(
      screen.getByRole("button", {
        name: "Remove First from queue",
      }),
    );

    expect(po.removeFromQueue).toHaveBeenCalledWith(0);
  });

  it("when Clear queue is pressed, clears the queue and closes the drawer", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    po.renderPlaybackQueueDrawer({ onClose });

    await user.click(screen.getByRole("button", { name: "Clear queue" }));

    expect(po.clearQueue).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps reorder grips enabled while queue status is shown", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    po.mockUseReleasePlaybackState.mockReturnValue({
      isQueueBuilding: false,
      isSimilarQueueLoading: false,
      queueAutopopulateSource: "similar-tail",
    });
    po.renderPlaybackQueueDrawer();

    const reorder = screen.getByRole("button", { name: "Reorder First" });
    expect(reorder).toBeEnabled();
    await user.click(reorder);
  });
});
