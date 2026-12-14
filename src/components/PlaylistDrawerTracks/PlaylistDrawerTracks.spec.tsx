import { beforeEach, describe, expect, it } from "@jest/globals";
import { PlaylistDrawerTracksPageObject } from "src/components/PlaylistDrawerTracks/PlaylistDrawerTracks.po";
import { PLAYLIST_DRAWER_EMPTY_TRACKS_DESCRIPTION } from "src/constants/playlistDrawerCopy.constants";
import { screen } from "test-utils";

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

    expect(screen.getByTestId(po.testId)).toBeInTheDocument();
    expect(screen.getByText("No playlist selected")).toBeInTheDocument();
    expect(
      screen.getByText("Create a playlist or pick one from the menu above."),
    ).toBeInTheDocument();
  });
});
