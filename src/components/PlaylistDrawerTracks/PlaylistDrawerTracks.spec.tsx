import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { PlaylistDrawerTracksPageObject } from "src/components/PlaylistDrawerTracks/PlaylistDrawerTracks.po";
import { PLAYLIST_DRAWER_EMPTY_TRACKS_DESCRIPTION } from "src/constants/playlistDrawerCopy.constants";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { readLastPlayedPlaylistId } from "src/utils/lastPlayedPlaylistStorage";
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

  it("when the playlist detail is loading, shows the loading message", () => {
    po.mockActivePlaylistPending();
    po.renderPlaylistDrawerTracksWithPlaylist();

    expect(screen.getByText("Loading playlist...")).toBeInTheDocument();
  });

  it("when the playlist cannot be loaded, shows the not-found empty state", async () => {
    po.mockActivePlaylistNotFound();
    po.renderPlaylistDrawerTracksWithPlaylist();

    expect(await screen.findByText("Playlist not found")).toBeInTheDocument();
    expect(
      screen.getByText("Choose another playlist or create a new one."),
    ).toBeInTheDocument();
  });

  it("when the play row is pressed, records the last played playlist for the signed-in user", async () => {
    localStorage.clear();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const playlist = po.mockActivePlaylistWithPlayableTracks();
    po.renderPlaylistDrawerTracksWithPlaylist();

    const playRow = await screen.findByText("Test Artist");
    await user.click(playRow.closest("button") as HTMLButtonElement);

    await waitFor(() => {
      expect(readLastPlayedPlaylistId("123")).toBe(playlist.id);
    });
  });

  it("when Remove from playlist is chosen, calls removeTrackFromPlaylist for that track key", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const track = playlistTrackRowFactory.opening({
      youtube_id: "dQw4w9WgXcQ",
      youtube_id_user_set: false,
    });
    po.mockActivePlaylistWithTracks([track]);
    po.renderPlaylistDrawerTracksWithPlaylist();

    await user.click(
      await screen.findByRole("button", { name: "Actions for A1 - Opening" }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Remove from playlist" }),
    );

    await waitFor(() => {
      expect(po.mockApi.removeTrackFromPlaylist).toHaveBeenCalledWith(
        expect.any(String),
        track.track_key,
      );
    });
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
