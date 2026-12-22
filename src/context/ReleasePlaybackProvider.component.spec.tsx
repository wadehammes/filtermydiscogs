import { describe, expect, it } from "@jest/globals";
import { ReleasePlaybackProvider } from "src/context/ReleasePlaybackProvider.component";
import { useReleasePlaybackState } from "src/context/releasePlayback.context";
import { useReleasePlaybackState as useReleasePlaybackStateHook } from "src/context/useReleasePlaybackState.hook";
import type {
  ReleasePlaybackActions,
  ReleasePlaybackState,
} from "src/types/releasePlaybackContext.types";
import { render, screen } from "test-utils";

const idlePlaybackState: ReleasePlaybackState = {
  release: null,
  tracks: [],
  videos: [],
  queue: [],
  autoPlayOnQueueAdd: true,
  extendQueueWithSimilarReleases: false,
  activeTrackIndex: 0,
  activeTrackPosition: null,
  pendingTrackPosition: null,
  activeTrack: null,
  activeVideoId: null,
  embedVideoId: null,
  playbackVideoId: null,
  activePlaybackTitle: null,
  activePlaybackArtist: null,
  isReleasePreview: false,
  isPlaying: false,
  isPaused: false,
  isMiniPlayerVisible: false,
  shouldAutoplayEmbed: false,
  isPlaybackEmbedMounted: false,
  playbackEmbedRemountNonce: 0,
  isPlaybackReady: false,
  isDockProgressChromeVisible: false,
  canPlayPrevious: false,
  canPlayNext: false,
  isLoading: false,
  isQueueBuilding: false,
  isSimilarQueueLoading: false,
  queueAutopopulateSource: null,
  isPlaybackVideoLoading: false,
  isPlaybackVideoTransitionPending: false,
  isPlaybackDockMuted: false,
};

const idlePlaybackActions: ReleasePlaybackActions = {
  startPlayback: () => undefined,
  startReleasePreview: () => undefined,
  addToQueue: () => undefined,
  addPreviewToQueue: () => undefined,
  removeAlbumTracksFromQueue: () => undefined,
  removeFromQueue: () => undefined,
  reorderQueue: () => undefined,
  playQueueAtIndex: () => undefined,
  playNext: () => undefined,
  playPrevious: () => undefined,
  togglePlayback: () => undefined,
  registerPlaybackIframe: () => undefined,
  notifyPlaybackIframeLoaded: () => undefined,
  notifyPlaybackVideoLoadStarted: () => undefined,
  notifyPlaybackVideoPresentationReady: () => undefined,
  resumePlaybackFromGesture: () => undefined,
  clearQueue: () => undefined,
  replaceUpcomingQueue: () => undefined,
  stopPlayback: () => undefined,
  seekPlayback: () => undefined,
  setPlaybackVolume: () => undefined,
  togglePlaybackMute: () => undefined,
};

jest.mock("src/hooks/useReleasePlaybackProvider.hook", () => ({
  useReleasePlaybackProvider: jest.fn(() => ({
    stateValue: idlePlaybackState,
    actionsValue: idlePlaybackActions,
    embedProgressValue: { embedProgress: null },
    queue: [],
    isMiniPlayerVisible: false,
  })),
}));

const PlaybackProbe = () => {
  const { isPlaying } = useReleasePlaybackState();

  return (
    <div data-testid="fmdPlaybackProbe">{isPlaying ? "playing" : "idle"}</div>
  );
};

describe("ReleasePlaybackProvider", () => {
  it("exposes useReleasePlaybackState from the colocated hook module", () => {
    expect(useReleasePlaybackStateHook).toBe(useReleasePlaybackState);
  });

  it("wires useReleasePlaybackProvider values into playback context", () => {
    render(
      <ReleasePlaybackProvider>
        <PlaybackProbe />
      </ReleasePlaybackProvider>,
    );

    expect(screen.getByTestId("fmdPlaybackProbe")).toHaveTextContent("idle");
  });
});
