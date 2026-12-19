import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { PlaylistDrawerTrackItemPageObject } from "src/components/PlaylistDrawerTrackItem/PlaylistDrawerTrackItem.po";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { screen, waitFor } from "test-utils";

let po: PlaylistDrawerTrackItemPageObject;

describe("PlaylistDrawerTrackItem", () => {
  beforeEach(() => {
    po = new PlaylistDrawerTrackItemPageObject();
  });

  it("when the artwork open control is pressed, opens the release without starting playback", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onPlayTrack = jest.fn();
    const onReleaseClick = jest.fn();
    const track = playlistTrackRowFactory.opening();

    po.renderPlaylistDrawerTrackItem({ track, onPlayTrack, onReleaseClick });

    await user.click(screen.getByRole("button", { name: "Open Test Album" }));

    expect(onReleaseClick).toHaveBeenCalledWith(track.instance_id);
    expect(onPlayTrack).not.toHaveBeenCalled();
  });

  it("when the play row is pressed, calls onPlayTrack with that track", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onPlayTrack = jest.fn();
    const track = playlistTrackRowFactory.opening();

    po.renderPlaylistDrawerTrackItem({ track, onPlayTrack });

    const playRow = screen.getByText("Test Artist").closest("button");
    expect(playRow).toBeTruthy();
    await user.click(playRow as HTMLButtonElement);

    expect(onPlayTrack).toHaveBeenCalledWith(track);
  });

  it("shows a playing indicator when the track matches active playback", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const track = playlistTrackRowFactory.opening();

    po.mockPlaybackState({
      release,
      activeTrackPosition: "A1",
      isMiniPlayerVisible: true,
      isPlaying: true,
      isPaused: false,
    });
    po.renderPlaylistDrawerTrackItem({ track, release });

    expect(screen.getByTestId("fmdPlayingIndicator")).toHaveAttribute(
      "data-playback-state",
      "playing",
    );
    expect(screen.getByTestId(po.testId)).toHaveAttribute(
      "data-playlist-track-active",
      "",
    );
  });

  it("shows Add YouTube URL when youtube_id is auto-synced only", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const track = playlistTrackRowFactory.opening({
      youtube_id: "dQw4w9WgXcQ",
      youtube_id_user_set: false,
    });

    po.renderPlaylistDrawerTrackItem({
      track,
      onPlayTrack: jest.fn(),
      onEditYoutube: jest.fn(),
    });

    await user.click(
      screen.getByRole("button", { name: "Actions for A1 - Opening" }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("menuitem", { name: "Add YouTube URL" }),
      ).toBeVisible();
    });
  });

  it("when the row menu Edit YouTube URL item is chosen, calls onEditYoutube", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onEditYoutube = jest.fn();
    const track = playlistTrackRowFactory.opening();

    po.renderPlaylistDrawerTrackItem({
      track,
      onPlayTrack: jest.fn(),
      onEditYoutube,
    });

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

  it("shows drag-to-reorder helper text on the reorder grip", () => {
    po.renderPlaylistDrawerTrackItem({ setDragHandleRef: () => {} });

    expect(screen.getByRole("button", { name: /Reorder / })).toHaveAttribute(
      "title",
      "Drag to reorder",
    );
  });

  it("does not show a playing indicator for a different track", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });

    po.mockPlaybackState({
      release,
      activeTrackPosition: "B1",
      isMiniPlayerVisible: true,
      isPlaying: true,
    });
    po.renderPlaylistDrawerTrackItem({ release });

    expect(screen.queryByTestId("fmdPlayingIndicator")).toBeNull();
  });
});
