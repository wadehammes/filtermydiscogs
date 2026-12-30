import { describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { ReleaseMiniPlayerTransportControls } from "src/components/ReleaseMiniPlayer/ReleaseMiniPlayerTransportControls.component";
import { render, screen } from "test-utils";

describe("ReleaseMiniPlayerTransportControls", () => {
  it("toggles playback from the transport bar", async () => {
    const user = userEvent.setup();
    const onTogglePlayback = jest.fn();

    render(
      <ReleaseMiniPlayerTransportControls
        isMobileLayout={false}
        crateToggleButton={null}
        isQueueOpen={false}
        queueButtonAriaLabel="Open queue"
        onQueueToggle={() => undefined}
        isPlaybackReady
        isVideoPanelExpanded={false}
        onVideoToggle={() => undefined}
        hasPrevious={false}
        hasNext={false}
        isPaused
        onPlayPrevious={() => undefined}
        onTogglePlayback={onTogglePlayback}
        onPlayNext={() => undefined}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(onTogglePlayback).toHaveBeenCalledTimes(1);
  });

  it("does not render the video toggle when playback is not ready", () => {
    render(
      <ReleaseMiniPlayerTransportControls
        isMobileLayout={false}
        crateToggleButton={null}
        isQueueOpen={false}
        queueButtonAriaLabel="Open queue"
        onQueueToggle={() => undefined}
        isPlaybackReady={false}
        isVideoPanelExpanded={false}
        onVideoToggle={() => undefined}
        hasPrevious={false}
        hasNext={false}
        isPaused
        onPlayPrevious={() => undefined}
        onTogglePlayback={() => undefined}
        onPlayNext={() => undefined}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Show video" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Hide video" }),
    ).not.toBeInTheDocument();
  });

  it("renders the video toggle when playback is ready", () => {
    render(
      <ReleaseMiniPlayerTransportControls
        isMobileLayout={false}
        crateToggleButton={null}
        isQueueOpen={false}
        queueButtonAriaLabel="Open queue"
        onQueueToggle={() => undefined}
        isPlaybackReady
        isVideoPanelExpanded={false}
        onVideoToggle={() => undefined}
        hasPrevious={false}
        hasNext={false}
        isPaused
        onPlayPrevious={() => undefined}
        onTogglePlayback={() => undefined}
        onPlayNext={() => undefined}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Show video" }),
    ).toBeInTheDocument();
  });

  it("when previous is available, runs play previous on press", async () => {
    const user = userEvent.setup();
    const onPlayPrevious = jest.fn();

    render(
      <ReleaseMiniPlayerTransportControls
        isMobileLayout={false}
        crateToggleButton={null}
        isQueueOpen={false}
        queueButtonAriaLabel="Open queue"
        onQueueToggle={() => undefined}
        isPlaybackReady
        isVideoPanelExpanded={false}
        onVideoToggle={() => undefined}
        hasPrevious
        hasNext={false}
        isPaused
        onPlayPrevious={onPlayPrevious}
        onTogglePlayback={() => undefined}
        onPlayNext={() => undefined}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Previous track" }));

    expect(onPlayPrevious).toHaveBeenCalledTimes(1);
  });

  it("when not mobile layout, renders circular controls without the segment row", () => {
    render(
      <ReleaseMiniPlayerTransportControls
        isMobileLayout={false}
        crateToggleButton={null}
        isQueueOpen={false}
        queueButtonAriaLabel="Open queue"
        onQueueToggle={() => undefined}
        isPlaybackReady
        isVideoPanelExpanded={false}
        onVideoToggle={() => undefined}
        hasPrevious
        hasNext
        isPaused
        onPlayPrevious={() => undefined}
        onTogglePlayback={() => undefined}
        onPlayNext={() => undefined}
      />,
    );

    expect(
      screen.queryByTestId("fmdReleaseMiniPlayerTransportSegments"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Play$/ })).toBeInTheDocument();
  });

  it("when mobile layout and playback is not ready, keeps a disabled video segment", () => {
    render(
      <ReleaseMiniPlayerTransportControls
        isMobileLayout
        crateToggleButton={<span data-testid="crate-slot" />}
        isQueueOpen={false}
        queueButtonAriaLabel="Open queue"
        onQueueToggle={() => undefined}
        isPlaybackReady={false}
        isVideoPanelExpanded={false}
        onVideoToggle={() => undefined}
        hasPrevious={false}
        hasNext={false}
        isPaused
        onPlayPrevious={() => undefined}
        onTogglePlayback={() => undefined}
        onPlayNext={() => undefined}
      />,
    );

    expect(
      screen.getByTestId("fmdReleaseMiniPlayerTransportSegments"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show video" })).toBeDisabled();
    expect(
      screen.getByTestId("fmdReleaseMiniPlayerTransportSegments"),
    ).toHaveAttribute("data-segment-count", "6");
  });

  it("when mobile layout and playback is ready, renders seven segment actions", () => {
    render(
      <ReleaseMiniPlayerTransportControls
        isMobileLayout
        crateToggleButton={<span data-testid="crate-slot" />}
        volumeControl={<span data-testid="volume-slot" />}
        isQueueOpen={false}
        queueButtonAriaLabel="Open queue"
        onQueueToggle={() => undefined}
        isPlaybackReady
        isVideoPanelExpanded={false}
        onVideoToggle={() => undefined}
        hasPrevious
        hasNext
        isPaused
        onPlayPrevious={() => undefined}
        onTogglePlayback={() => undefined}
        onPlayNext={() => undefined}
      />,
    );

    const segments = screen.getByTestId(
      "fmdReleaseMiniPlayerTransportSegments",
    );
    expect(segments).toHaveAttribute("data-segment-count", "7");
    expect(screen.getByRole("button", { name: "Play" })).toHaveAttribute(
      "data-primary-transport",
      "true",
    );
  });

  it("when the queue button is pressed, opens the queue drawer", async () => {
    const user = userEvent.setup();
    const onQueueToggle = jest.fn();

    render(
      <ReleaseMiniPlayerTransportControls
        isMobileLayout={false}
        crateToggleButton={null}
        isQueueOpen={false}
        queueButtonAriaLabel="Open queue"
        onQueueToggle={onQueueToggle}
        isPlaybackReady
        isVideoPanelExpanded={false}
        onVideoToggle={() => undefined}
        hasPrevious={false}
        hasNext={false}
        isPaused
        onPlayPrevious={() => undefined}
        onTogglePlayback={() => undefined}
        onPlayNext={() => undefined}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Open queue" }));

    expect(onQueueToggle).toHaveBeenCalledTimes(1);
  });
});
