import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { PlaylistDrawerFooterPageObject } from "src/components/PlaylistDrawerFooter/PlaylistDrawerFooter.po";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import { setupMockMatchMedia } from "src/tests/mocks/mockMatchMedia.mock";
import { readLastPlayedPlaylistId } from "src/utils/lastPlayedPlaylistStorage";
import { screen, waitFor } from "test-utils";

let po: PlaylistDrawerFooterPageObject;

describe("PlaylistDrawerFooter", () => {
  beforeEach(() => {
    po = new PlaylistDrawerFooterPageObject();
  });

  it("opens the rename dialog from the More menu on desktop", async () => {
    setupMockMatchMedia({ desktop: true });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const playlist = po.mockActivePlaylist();
    po.renderPlaylistDrawerFooter(playlist.id);

    await user.click(screen.getByRole("button", { name: "More" }));
    await waitFor(() => {
      expect(
        screen.getByRole("menuitem", { name: "Rename" }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("menuitem", { name: "Rename" }));

    expect(screen.getByTestId(po.renameDialogTestId)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Rename playlist" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Playlist name")).toHaveValue(playlist.name);
  });

  it("opens the rename dialog from the mobile actions menu", async () => {
    setupMockMatchMedia({ desktop: false });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const playlist = po.mockActivePlaylist();
    po.renderPlaylistDrawerFooter(playlist.id);

    await user.click(screen.getByRole("button", { name: "More" }));
    await waitFor(() => {
      expect(
        screen.getByRole("menuitem", { name: "Rename" }),
      ).toBeInTheDocument();
    });
    await user.click(screen.getByRole("menuitem", { name: "Rename" }));

    expect(screen.getByTestId(po.renameDialogTestId)).toBeInTheDocument();
  });

  it("when the playlist has no tracks, disables Play and Queue", async () => {
    setupMockMatchMedia({ desktop: true });
    const emptyPlaylist = po.mockActivePlaylist(
      playlistDetailFactory.build({ tracks: [] }),
    );
    po.renderPlaylistDrawerFooter(emptyPlaylist.id);

    const publicLinkSwitch = screen.getByRole("switch", {
      name: /Public link/i,
    });
    await waitFor(() => {
      expect(publicLinkSwitch).not.toBeDisabled();
    });

    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
    expect(
      screen.getByTestId("fmdPlaylistDrawerAddToQueueButton"),
    ).toBeDisabled();
  });

  it("when Play is clicked, records the last played playlist for the signed-in user", async () => {
    setupMockMatchMedia({ desktop: true });
    localStorage.clear();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const playlist = po.mockActivePlaylistWithPlayableTracks();
    po.renderPlaylistDrawerFooter(playlist.id);

    await user.click(screen.getByRole("button", { name: "Play" }));

    await waitFor(() => {
      expect(readLastPlayedPlaylistId("123")).toBe(playlist.id);
    });
  });

  it("when rename is saved with a new name, updates the playlist", async () => {
    setupMockMatchMedia({ desktop: true });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const playlist = po.mockActivePlaylist();
    po.renderPlaylistDrawerFooter(playlist.id);

    await user.click(screen.getByRole("button", { name: "More" }));
    await user.click(await screen.findByRole("menuitem", { name: "Rename" }));

    const nameField = screen.getByLabelText("Playlist name");
    await user.clear(nameField);
    await user.type(nameField, "Renamed playlist");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(po.mockApi.updatePlaylist).toHaveBeenCalledWith(playlist.id, {
        name: "Renamed playlist",
      });
    });
  });

  it("when delete is confirmed, deletes the playlist", async () => {
    setupMockMatchMedia({ desktop: true });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const playlist = po.mockActivePlaylist();
    po.renderPlaylistDrawerFooter(playlist.id);

    await user.click(screen.getByRole("button", { name: "More" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await user.click(
      screen.getByRole("button", { name: "Delete", hidden: false }),
    );

    await waitFor(() => {
      expect(po.mockApi.deletePlaylist).toHaveBeenCalledWith(playlist.id);
    });
  });

  it("opens the delete confirm dialog from the More menu on desktop", async () => {
    setupMockMatchMedia({ desktop: true });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const playlist = po.mockActivePlaylist();
    po.renderPlaylistDrawerFooter(playlist.id);

    await user.click(screen.getByRole("button", { name: "More" }));
    await waitFor(() => {
      expect(
        screen.getByRole("menuitem", { name: "Delete" }),
      ).toBeInTheDocument();
    });
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));

    expect(
      screen.getByRole("heading", { name: "Delete playlist?" }),
    ).toBeInTheDocument();
  });
});
