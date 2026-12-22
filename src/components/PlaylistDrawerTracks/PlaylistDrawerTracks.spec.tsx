import type { DragEndEvent } from "@dnd-kit/core";
import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import {
  capturePlaylistDrawerDragEnd,
  mockPlayPlaylistTrack,
  mockSyncPlaylistQueueToTrackOrder,
  PlaylistDrawerTracksPageObject,
} from "src/components/PlaylistDrawerTracks/PlaylistDrawerTracks.po";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { PLAYLIST_DRAWER_EMPTY_TRACKS_DESCRIPTION } from "src/constants/playlistDrawerCopy.constants";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { buildE2eReleaseDetailWithYoutubeVideoId } from "src/tests/msw/e2eReleaseDetailData";
import { E2E_DISCOGS_RELEASE_ID_ONE } from "src/tests/msw/e2eSession.constants";
import { writeLastPlayedPlaylistId } from "src/utils/lastPlayedPlaylistStorage";
import { screen, waitFor, within } from "test-utils";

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

  it("when a track play row is pressed, starts playlist playback and records the last played playlist", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const tracks = [
      playlistTrackRowFactory.opening({
        youtube_id: "abc12345678",
        youtube_id_user_set: true,
      }),
    ];
    po.mockActivePlaylistWithTracks(tracks);
    po.renderPlaylistDrawerTracksWithPlaylist();

    const trackItem = await screen.findByTestId("fmdPlaylistDrawerTrackItem");
    await user.click(within(trackItem).getByText("Test Artist"));

    expect(mockPlayPlaylistTrack).toHaveBeenCalledWith(tracks[0], tracks);
    expect(writeLastPlayedPlaylistId).toHaveBeenCalled();
  });

  it("when Add YouTube URL is chosen for a row without a cached embed, resolves Discogs embed into the dialog", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    po.mockDiscogsReleaseDetail(
      buildE2eReleaseDetailWithYoutubeVideoId(
        E2E_DISCOGS_RELEASE_ID_ONE,
        "Test Album",
        E2E_EMBED_MOCK_VIDEO_IDS.normal,
      ),
    );

    po.mockActivePlaylistWithTracks([
      playlistTrackRowFactory.opening({
        youtube_id: null,
        youtube_id_user_set: false,
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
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
      expect(po.apiMock.discogsRelease).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Add a YouTube video" }),
      ).toBeInTheDocument();
    });
  });

  it("when drag ends with a new order, syncs the playlist queue and persists the reorder", async () => {
    const first = playlistTrackRowFactory.opening({
      track_key: "9001:A1",
      track_position: "A1",
      sort_order: 1,
    });
    const second = playlistTrackRowFactory.opening({
      track_key: "9001:A2",
      track_position: "A2",
      sort_order: 2,
      track_title: "Second",
    });

    po.mockActivePlaylistWithTracks([first, second]);
    po.renderPlaylistDrawerTracksWithPlaylist();

    await waitFor(() => {
      expect(capturePlaylistDrawerDragEnd).toBeDefined();
    });

    capturePlaylistDrawerDragEnd?.({
      active: { id: first.track_key },
      over: { id: second.track_key },
    } as DragEndEvent);

    await waitFor(() => {
      expect(mockSyncPlaylistQueueToTrackOrder).toHaveBeenCalled();
    });

    expect(po.apiMock.reorderPlaylistTracks).toHaveBeenCalled();
  });
});
