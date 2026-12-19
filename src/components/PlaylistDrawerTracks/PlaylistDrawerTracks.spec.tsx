import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { PlaylistDrawerTracksPageObject } from "src/components/PlaylistDrawerTracks/PlaylistDrawerTracks.po";
import { PLAYLIST_DRAWER_EMPTY_TRACKS_DESCRIPTION } from "src/constants/playlistDrawerCopy.constants";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { screen, waitFor } from "test-utils";

let po: PlaylistDrawerTracksPageObject;

describe("PlaylistDrawerTracks", () => {
  beforeEach(() => {
    po = new PlaylistDrawerTracksPageObject();
  });

  it("when a playlist has no tracks, shows how to add from the release modal", async () => {
    po.mockActivePlaylistWithTracks([]);
    po.renderPlaylistDrawerTracksWithPlaylist();

    expect(
      await screen.findByText(PLAYLIST_DRAWER_EMPTY_TRACKS_DESCRIPTION),
    ).toBeInTheDocument();
  });

  it("when no playlist is selected, shows the empty-state copy", () => {
    po.renderPlaylistDrawerTracks();
    expect(screen.getByText("No playlist selected")).toBeInTheDocument();
    expect(
      screen.getByText("Create a playlist or pick one from the menu above."),
    ).toBeInTheDocument();
  });

  it("when Add YouTube URL is chosen, opens the dialog for that track", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    po.mockActivePlaylistWithTracks([
      playlistTrackRowFactory.opening({
        youtube_id: "dQw4w9WgXcQ",
        youtube_id_user_set: false,
      }),
    ]);
    po.renderPlaylistDrawerTracksWithPlaylist();

    await user.click(
      await screen.findByRole("button", { name: "Actions for A1 - Opening" }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Add YouTube URL" }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Add a YouTube video" }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText("Test Artist · Test Album")).toBeInTheDocument();
    expect(screen.getByText("A1 · Opening")).toBeInTheDocument();
  });
});
