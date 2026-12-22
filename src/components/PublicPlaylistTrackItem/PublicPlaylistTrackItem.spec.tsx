import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { PublicPlaylistTrackItemPageObject } from "src/components/PublicPlaylistTrackItem/PublicPlaylistTrackItem.po";
import { PUBLIC_PLAYBACK_VIDEO_REPORT_ERROR_CODE } from "src/lib/sentry/playbackSkipSentrySource";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { buildPublicPlaybackVideoReportEntry } from "src/utils/buildPublicPlaybackVideoReportEntry";
import { fireEvent, screen } from "test-utils";

const defaultPublicPlaylistId = "11111111-2222-3333-4444-555555555555";

let po: PublicPlaylistTrackItemPageObject;

describe("PublicPlaylistTrackItem", () => {
  beforeEach(() => {
    po = new PublicPlaylistTrackItemPageObject();
  });

  it("when the artwork open control is pressed, opens the release without starting playback", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onPlayTrack = jest.fn();
    const onReleaseClick = jest.fn();
    const track = playlistTrackRowFactory.opening();
    const release = releaseFactory.withDisplayDefaults({
      instance_id: track.instance_id,
    });

    po.renderPublicPlaylistTrackItem({
      track,
      release,
      onPlayTrack,
      onReleaseClick,
    });

    await user.click(screen.getByRole("button", { name: "Open Test Album" }));

    expect(onReleaseClick).toHaveBeenCalledWith(track.instance_id);
    expect(onPlayTrack).not.toHaveBeenCalled();
    expect(po.togglePlayback).not.toHaveBeenCalled();
  });

  it("when the inactive play row is pressed, calls onPlayTrack with that track", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onPlayTrack = jest.fn();
    const track = playlistTrackRowFactory.opening();

    po.renderPublicPlaylistTrackItem({ track, onPlayTrack });

    const playRow = screen.getByText("Test Artist").closest("button");
    expect(playRow).toBeTruthy();
    await user.click(playRow as HTMLButtonElement);

    expect(onPlayTrack).toHaveBeenCalledWith(track);
  });

  it("when the active play row is pressed, toggles playback instead of calling onPlayTrack", async () => {
    const user = userEvent.setup();
    const onPlayTrack = jest.fn();
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    po.mockPlaybackState({
      release,
      activeTrackPosition: "A1",
      isMiniPlayerVisible: true,
      isPlaying: true,
      isPaused: false,
    });
    po.renderPublicPlaylistTrackItem({ onPlayTrack });

    const playRow = screen.getByText("Test Artist").closest("button");
    expect(playRow).toBeTruthy();
    await user.click(playRow as HTMLButtonElement);

    expect(po.togglePlayback).toHaveBeenCalledTimes(1);
    expect(onPlayTrack).not.toHaveBeenCalled();
  });

  it("shows track duration in the trailing column when provided", () => {
    po.renderPublicPlaylistTrackItem({ trackDuration: "4:05" });

    expect(screen.getByText("4:05")).toBeVisible();
  });

  it("shows a play control on inactive rows", () => {
    po.renderPublicPlaylistTrackItem();

    expect(
      screen.getByTestId("fmdPublicPlaylistTrackPlaybackControl"),
    ).toHaveAccessibleName("Play A1 - Opening");
    expect(screen.queryByTestId("fmdPlayingIndicator")).toBeNull();
  });

  it("warms playlist playback on pointer enter when the row can play", () => {
    const onWarmPlaylistTrackPlayback = jest.fn();
    const track = playlistTrackRowFactory.opening();

    po.renderPublicPlaylistTrackItem({
      track,
      onWarmPlaylistTrackPlayback,
    });

    const row = screen.getByTestId(
      "fmdPublicPlaylistTrackItem",
    ).firstElementChild;
    expect(row).toBeTruthy();
    fireEvent.pointerEnter(row as Element);

    expect(onWarmPlaylistTrackPlayback).toHaveBeenCalledWith(track);
  });

  it("does not warm playback on pointer enter when YouTube is required but missing", () => {
    const onWarmPlaylistTrackPlayback = jest.fn();
    const track = playlistTrackRowFactory.opening({ youtube_id: null });

    po.renderPublicPlaylistTrackItem({
      track,
      requireYoutubeForPlayback: true,
      onWarmPlaylistTrackPlayback,
    });

    const row = screen.getByTestId(
      "fmdPublicPlaylistTrackItem",
    ).firstElementChild;
    expect(row).toBeTruthy();
    fireEvent.pointerEnter(row as Element);

    expect(onWarmPlaylistTrackPlayback).not.toHaveBeenCalled();
  });

  it("omits playback controls when requireYoutubeForPlayback is set and the row has no YouTube id", () => {
    const track = playlistTrackRowFactory.opening({ youtube_id: null });
    po.renderPublicPlaylistTrackItem({
      track,
      requireYoutubeForPlayback: true,
    });

    expect(
      screen.queryByTestId("fmdPublicPlaylistTrackPlaybackControl"),
    ).toBeNull();
  });

  it("shows a playing indicator on the active row while playback is running", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    po.mockPlaybackState({
      release,
      activeTrackPosition: "A1",
      isMiniPlayerVisible: true,
      isPlaying: true,
      isPaused: false,
    });
    po.renderPublicPlaylistTrackItem();

    expect(screen.getByTestId("fmdPlayingIndicator")).toHaveAttribute(
      "data-playback-state",
      "playing",
    );
    expect(
      screen.getByTestId("fmdPublicPlaylistTrackPlaybackControl"),
    ).toHaveAccessibleName("Pause A1 - Opening");
  });

  it("shows a pause icon on the active row when playback is paused", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    po.mockPlaybackState({
      release,
      activeTrackPosition: "A1",
      isMiniPlayerVisible: true,
      isPlaying: false,
      isPaused: true,
    });
    po.renderPublicPlaylistTrackItem();

    expect(screen.queryByTestId("fmdPlayingIndicator")).toBeNull();
    expect(
      screen.getByTestId("fmdPublicPlaylistTrackPlaybackControl"),
    ).toHaveAccessibleName("Resume A1 - Opening");
  });

  it("toggles playback from the trailing control when the row is active", async () => {
    const user = userEvent.setup();
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    po.mockPlaybackState({
      release,
      activeTrackPosition: "A1",
      isMiniPlayerVisible: true,
      isPlaying: true,
      isPaused: false,
    });
    po.renderPublicPlaylistTrackItem();

    await user.click(
      screen.getByTestId("fmdPublicPlaylistTrackPlaybackControl"),
    );

    expect(po.togglePlayback).toHaveBeenCalledTimes(1);
  });

  it("shows a report control when the row has a YouTube id after hovering the row", async () => {
    const user = userEvent.setup();
    po.renderPublicPlaylistTrackItem();

    await user.hover(screen.getByTestId(po.testId));

    expect(
      screen.getByTestId("fmdPublicPlaylistTrackReportWrongVideo"),
    ).toHaveAccessibleName("Report");
  });

  it("omits the report control when the row has no YouTube id", () => {
    po.renderPublicPlaylistTrackItem({
      track: playlistTrackRowFactory.opening({ youtube_id: null }),
    });

    expect(
      screen.queryByTestId("fmdPublicPlaylistTrackReportWrongVideo"),
    ).toBeNull();
  });

  it("opens the skip report dialog with public playback context when Report is pressed", async () => {
    const user = userEvent.setup();
    const track = playlistTrackRowFactory.opening({
      track_key: "rpt-key",
      youtube_id: "ytid1234567",
    });
    const release = releaseFactory.withDisplayDefaults({
      instance_id: track.instance_id,
    });
    po.renderPublicPlaylistTrackItem({ track, release });

    await user.hover(screen.getByTestId(po.testId));
    await user.click(
      screen.getByTestId("fmdPublicPlaylistTrackReportWrongVideo"),
    );

    expect(po.openPlaybackSkipReportDialog).toHaveBeenCalledTimes(1);
    expect(po.openPlaybackSkipReportDialog).toHaveBeenCalledWith(
      buildPublicPlaybackVideoReportEntry(
        defaultPublicPlaylistId,
        track,
        release,
      ),
    );
    expect(po.openPlaybackSkipReportDialog.mock.calls[0]?.[0]?.errorCode).toBe(
      PUBLIC_PLAYBACK_VIDEO_REPORT_ERROR_CODE,
    );
  });
});
