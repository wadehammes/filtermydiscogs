import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { PlaylistDrawerPageObject } from "src/components/PlaylistDrawer/PlaylistDrawer.po";
import { screen, waitFor } from "test-utils";

let po: PlaylistDrawerPageObject;

describe("PlaylistDrawer", () => {
  beforeEach(() => {
    po = new PlaylistDrawerPageObject();
  });

  it("when open on desktop with playlists available, shows the picker and resolves the first playlist for tracks", async () => {
    po.mockPlaylistsLoaded();
    po.renderPlaylistDrawer();

    await waitFor(() => {
      expect(
        screen.queryByText("Loading playlists..."),
      ).not.toBeInTheDocument();
    });

    expect(
      screen.getByRole("combobox", { name: "Select playlist" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("No playlist selected")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "New playlist" }),
    ).toBeInTheDocument();
  });

  it("when playlists fail to load, shows a retry button that fetches the list again", async () => {
    po.mockPlaylistsLoadFailure();
    po.renderPlaylistDrawer();

    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const retry = await screen.findByRole("button", { name: "Try again" });

    expect(
      screen.getByText("Couldn't load your playlists"),
    ).toBeInTheDocument();
    expect(screen.queryByText("No playlist selected")).not.toBeInTheDocument();

    const callsBeforeRetry = po.mockApi.playlists.mock.calls.length;
    await user.click(retry);

    await waitFor(() => {
      expect(po.mockApi.playlists.mock.calls.length).toBeGreaterThan(
        callsBeforeRetry,
      );
    });
  });
});
