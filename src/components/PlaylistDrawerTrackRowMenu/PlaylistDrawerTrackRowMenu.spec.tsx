import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { PlaylistDrawerTrackRowMenuPageObject } from "src/components/PlaylistDrawerTrackRowMenu/PlaylistDrawerTrackRowMenu.po";
import { screen, waitFor } from "test-utils";

let po: PlaylistDrawerTrackRowMenuPageObject;

describe("PlaylistDrawerTrackRowMenu", () => {
  beforeEach(() => {
    po = new PlaylistDrawerTrackRowMenuPageObject();
  });

  it("when Edit YouTube URL is chosen, calls onEditYoutube", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onEditYoutube = jest.fn();

    po.renderPlaylistDrawerTrackRowMenu({ onEditYoutube });

    await user.click(
      screen.getByRole("button", { name: "Actions for A1 - Opening" }),
    );
    await waitFor(() => {
      expect(
        screen.getByRole("menuitem", { name: "Edit YouTube URL" }),
      ).toBeVisible();
    });
    await user.click(
      screen.getByRole("menuitem", { name: "Edit YouTube URL" }),
    );

    expect(onEditYoutube).toHaveBeenCalledTimes(1);
  });

  it("when Remove from playlist is chosen, calls onRemove", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onRemove = jest.fn();

    po.renderPlaylistDrawerTrackRowMenu({
      hasSavedYoutubeId: false,
      onRemove,
    });

    await user.click(
      screen.getByRole("button", { name: "Actions for A1 - Opening" }),
    );
    await waitFor(() => {
      expect(
        screen.getByRole("menuitem", { name: "Remove from playlist" }),
      ).toBeVisible();
    });
    await user.click(
      screen.getByRole("menuitem", { name: "Remove from playlist" }),
    );

    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
