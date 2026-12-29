import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import {
  RELEASE_MINI_PLAYER_INSTANCE_ID,
  ReleaseMiniPlayerPageObject,
} from "src/components/ReleaseMiniPlayer/ReleaseMiniPlayer.po";
import { useReleasePlayback } from "src/context/releasePlayback.context";
import { basicInformationFactory } from "src/tests/factories/BasicInformation.factory";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { expectReleaseCrateMenuAbovePlaybackDock } from "src/tests/filterControlTestHelpers";
import { setupMockMatchMedia } from "src/tests/mocks/mockMatchMedia.mock";
import type { DiscogsRelease } from "src/types";
import {
  markPlaybackVideoIntroSeen,
  PLAYBACK_VIDEO_INTRO_STORAGE_KEY,
} from "src/utils/playbackVideoIntroStorage";
import { formatTrackPositionTitle } from "src/utils/userTrack";
import { act, render, screen, waitFor } from "test-utils";

const INSTANCE_ID = RELEASE_MINI_PLAYER_INSTANCE_ID;

const trackALabel = formatTrackPositionTitle("A", "Never Gonna Give You Up");
const trackBLabel = formatTrackPositionTitle(
  "B",
  "Never Gonna Give You Up (Instrumental)",
);
const shortTrackLabel = formatTrackPositionTitle("1", "Short A");

let po: ReleaseMiniPlayerPageObject;

const PlaybackStarter = () => {
  const { startPlayback } = useReleasePlayback();
  const collectionRelease = po.collectionRelease;

  return (
    <button
      type="button"
      onClick={() => {
        startPlayback({ release: collectionRelease, trackPosition: "A" });
      }}
    >
      Start playback
    </button>
  );
};

const EmptyQueueAdd = () => {
  const { addToQueue } = useReleasePlayback();

  return (
    <button
      type="button"
      onClick={() => {
        addToQueue({
          release: po.collectionRelease,
          trackPosition: "A",
          trackTitle: "Never Gonna Give You Up",
        });
      }}
    >
      Add to empty queue
    </button>
  );
};

const CrossReleasePlaybackStarter = ({
  secondRelease,
}: {
  secondRelease: DiscogsRelease;
}) => {
  const { startPlayback } = useReleasePlayback();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          startPlayback({
            release: po.collectionRelease,
            trackPosition: "A",
          });
        }}
      >
        Start playback
      </button>
      <button
        type="button"
        onClick={() => {
          startPlayback({
            release: secondRelease,
            trackPosition: "1",
          });
        }}
      >
        Start second release
      </button>
    </>
  );
};

const QueueAndPlaybackControls = ({
  secondRelease,
}: {
  secondRelease: DiscogsRelease;
}) => {
  const { startPlayback, addToQueue, queue } = useReleasePlayback();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          startPlayback({
            release: po.collectionRelease,
            trackPosition: "A",
          });
        }}
      >
        Start playback
      </button>
      <button
        type="button"
        onClick={() => {
          addToQueue({
            release: secondRelease,
            trackPosition: "1",
            trackTitle: "Short A",
          });
        }}
      >
        Queue second release
      </button>
      <span data-testid="fmdQueueLength">{queue.length}</span>
    </>
  );
};

const SessionEnder = () => {
  const { startPlayback, stopPlayback } = useReleasePlayback();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          startPlayback({
            release: po.collectionRelease,
            trackPosition: "A",
          });
        }}
      >
        Start playback
      </button>
      <button type="button" onClick={stopPlayback}>
        End session
      </button>
    </>
  );
};

const startPlaybackAndWaitForPlayer = async (
  user: ReturnType<typeof userEvent.setup>,
) => {
  await act(async () => {
    await user.click(screen.getByRole("button", { name: "Start playback" }));
  });

  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  await waitFor(() => {
    expect(po.mockApi.discogsRelease).toHaveBeenCalled();
  });

  await waitFor(() => {
    expect(
      screen.getByTestId("fmdPersistentYoutubeIframe"),
    ).toBeInTheDocument();
  });

  act(() => {
    screen
      .getByTestId("fmdPersistentYoutubeIframe")
      .dispatchEvent(new Event("load"));
  });
};

const showDockVideo = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: "Show video" }));
};

describe("ReleaseMiniPlayer", () => {
  beforeEach(() => {
    po = new ReleaseMiniPlayerPageObject();
  });

  it("is hidden until playback starts", async () => {
    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await waitFor(() => {
      expect(screen.queryByTestId("fmdReleaseMiniPlayer")).toBeNull();
    });
  });

  it("shows the video toggle when playback relies on a user YouTube override and the release has no Discogs videos", async () => {
    const overrideVideoId = "abc12345678";
    const trackKey = `${INSTANCE_ID}:A`;

    po.mockDiscogsReleaseWithoutVideos();
    po.mockTrackStatsForOverride(trackKey, overrideVideoId);

    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Show video|Hide video/ }),
      ).toBeInTheDocument();
    });
  });

  it("when gesture cold start is active, mounts a hidden iframe without URL autoplay on the embed src", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    expect(screen.getByTestId("fmdPersistentYoutubeIframe")).toHaveAttribute(
      "src",
      expect.stringContaining("youtube-nocookie.com/embed/te2jJncBVG4"),
    );
    expect(
      screen.getByTestId("fmdPersistentYoutubeIframe"),
    ).not.toHaveAttribute("src", expect.stringMatching(/autoplay=1/));
    expect(screen.getByTestId("fmdPersistentYoutubeIframe")).toHaveAttribute(
      "data-variant",
      "hidden",
    );
    expect(screen.getByText(trackALabel)).toBeInTheDocument();
  });

  it("keeps the dock video panel collapsed when playback becomes ready", async () => {
    localStorage.clear();
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    expect(screen.getByTestId("fmdReleaseMiniPlayer")).not.toHaveAttribute(
      "data-video-expanded",
    );
    expect(screen.getByTestId("fmdPersistentYoutubeIframe")).toHaveAttribute(
      "data-variant",
      "hidden",
    );
    expect(localStorage.getItem(PLAYBACK_VIDEO_INTRO_STORAGE_KEY)).toBeNull();

    await showDockVideo(user);

    expect(localStorage.getItem(PLAYBACK_VIDEO_INTRO_STORAGE_KEY)).toBe("true");
  });

  it("keeps the dock video panel collapsed when autoplay starts on desktop", async () => {
    markPlaybackVideoIntroSeen();
    setupMockMatchMedia({ desktop: true });
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    expect(screen.getByTestId("fmdReleaseMiniPlayer")).not.toHaveAttribute(
      "data-video-expanded",
    );
    expect(screen.getByTestId("fmdPersistentYoutubeIframe")).toHaveAttribute(
      "data-variant",
      "hidden",
    );
  });

  it("keeps the dock video panel collapsed when autoplay starts on mobile", async () => {
    markPlaybackVideoIntroSeen();
    setupMockMatchMedia({ desktop: false });
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    expect(screen.getByTestId("fmdReleaseMiniPlayer")).not.toHaveAttribute(
      "data-video-expanded",
    );
    expect(screen.getByTestId("fmdPersistentYoutubeIframe")).toHaveAttribute(
      "data-variant",
      "hidden",
    );
  });

  it("keeps the dock video panel collapsed when empty-queue add starts autoplay", async () => {
    markPlaybackVideoIntroSeen();
    setupMockMatchMedia({ desktop: false });
    document.body.setAttribute("data-collection-side-panel-open", "true");

    const user = userEvent.setup();

    render(<EmptyQueueAdd />, { wrapper: po.createWrapper() });

    await act(async () => {
      await user.click(
        screen.getByRole("button", { name: "Add to empty queue" }),
      );
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    });

    expect(screen.getByTestId(po.testId)).not.toHaveAttribute(
      "data-video-expanded",
    );
    expect(screen.getByTestId("fmdPersistentYoutubeIframe")).toHaveAttribute(
      "data-variant",
      "hidden",
    );

    document.body.removeAttribute("data-collection-side-panel-open");
  });

  it("expands and collapses the video panel without changing the embed src", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);
    await showDockVideo(user);

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    const embedSrc = iframe.getAttribute("src");

    expect(screen.getByRole("button", { name: "Hide video" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "Hide video" }).className,
    ).toMatch(/videoButtonActive/);

    expect(screen.getByTestId("fmdReleaseMiniPlayer")).toHaveAttribute(
      "data-video-expanded",
      "true",
    );
    expect(iframe).toHaveAttribute("data-variant", "visible");
    expect(iframe.getAttribute("src")).toBe(embedSrc);

    await user.click(screen.getByRole("button", { name: "Hide video" }));

    expect(screen.getByTestId("fmdReleaseMiniPlayer")).not.toHaveAttribute(
      "data-video-expanded",
    );
    expect(iframe).toHaveAttribute("data-variant", "hidden");
    expect(iframe.getAttribute("src")).toBe(embedSrc);

    await user.click(screen.getByRole("button", { name: "Show video" }));

    expect(screen.getByTestId("fmdReleaseMiniPlayer")).toHaveAttribute(
      "data-video-expanded",
      "true",
    );
    expect(iframe).toHaveAttribute("data-variant", "visible");
    expect(iframe.getAttribute("src")).toBe(embedSrc);
  });

  it("shows drag and resize handles when the video panel is expanded on desktop", async () => {
    setupMockMatchMedia({ desktop: true });
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);
    await showDockVideo(user);

    expect(
      screen.getByTestId("fmdReleasePlaybackVideoPanelHandle"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdReleasePlaybackVideoPanelResetButton"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdReleasePlaybackVideoPanelCloseButton"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdReleasePlaybackVideoPanel"),
    ).toBeInTheDocument();
    expect(
      screen.getAllByTestId("fmdReleasePlaybackVideoPanelResizeHandle"),
    ).toHaveLength(4);
  });

  it("uses a full-width docked video panel on mobile with a close bar", async () => {
    setupMockMatchMedia({ desktop: false });
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);
    await showDockVideo(user);

    expect(
      screen.getByTestId("fmdReleasePlaybackVideoPanel"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdReleasePlaybackVideoPanelCloseButton"),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("fmdReleasePlaybackVideoPanelHandle"),
    ).toBeNull();
    expect(
      screen.queryByTestId("fmdReleasePlaybackVideoPanelResizeHandle"),
    ).toBeNull();

    await user.click(screen.getByRole("button", { name: "Close video panel" }));

    expect(screen.getByTestId("fmdReleaseMiniPlayer")).not.toHaveAttribute(
      "data-video-expanded",
    );
  });

  it("keeps the mobile video panel expanded when the crate drawer opens", async () => {
    setupMockMatchMedia({ desktop: false });
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);
    await showDockVideo(user);

    document.body.insertAdjacentHTML(
      "beforeend",
      '<div data-collection-side-panel-open="true"></div>',
    );

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseMiniPlayer")).toHaveAttribute(
        "data-video-expanded",
        "true",
      );
    });

    document.querySelector("[data-collection-side-panel-open]")?.remove();
  });

  it("keeps the mobile video panel expanded when the filters drawer opens", async () => {
    setupMockMatchMedia({ desktop: false });
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);
    await showDockVideo(user);

    document.body.insertAdjacentHTML(
      "beforeend",
      '<div data-filters-drawer-open="true"></div>',
    );

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseMiniPlayer")).toHaveAttribute(
        "data-video-expanded",
        "true",
      );
    });

    document.querySelector("[data-filters-drawer-open]")?.remove();
  });

  it("opens the mobile video panel while the filters drawer is open", async () => {
    setupMockMatchMedia({ desktop: false });
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    document.body.insertAdjacentHTML(
      "beforeend",
      '<div data-filters-drawer-open="true"></div>',
    );

    await user.click(screen.getByRole("button", { name: "Show video" }));

    expect(screen.getByTestId("fmdReleaseMiniPlayer")).toHaveAttribute(
      "data-video-expanded",
      "true",
    );

    document.querySelector("[data-filters-drawer-open]")?.remove();
  });

  it("loads the next video via postMessage when advancing tracks with the panel visible", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);
    await showDockVideo(user);

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    const initialSrc = iframe.getAttribute("src");

    expect(initialSrc).toContain("te2jJncBVG4");
    expect(iframe).toHaveAttribute("data-variant", "visible");

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Next track" }),
      ).not.toBeDisabled();
    });

    po.mockLoadAndPlayYoutubeVideo.mockClear();

    await user.click(screen.getByRole("button", { name: "Next track" }));

    await waitFor(() => {
      expect(po.mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith(
        expect.objectContaining({
          iframe,
          videoId: "abc12345678",
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByText(trackBLabel)).toBeInTheDocument();
    });

    expect(iframe.getAttribute("src")).toBe(initialSrc);
  });

  it("loads the next video via postMessage when advancing tracks with the panel hidden", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    const initialSrc = iframe.getAttribute("src");

    expect(initialSrc).toContain("te2jJncBVG4");
    expect(iframe).toHaveAttribute("data-variant", "hidden");

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Next track" }),
      ).not.toBeDisabled();
    });

    await user.click(screen.getByRole("button", { name: "Next track" }));

    await waitFor(() => {
      expect(screen.getByText(trackBLabel)).toBeInTheDocument();
    });

    expect(iframe.getAttribute("src")).toBe(initialSrc);
    expect(po.mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith(
      expect.objectContaining({
        iframe,
        videoId: "abc12345678",
      }),
    );
  });

  it("shows the video panel without reloading the embed src after advancing while hidden", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    const initialSrc = iframe.getAttribute("src");

    expect(initialSrc).toContain("te2jJncBVG4");
    expect(iframe).toHaveAttribute("data-variant", "hidden");

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Next track" }),
      ).not.toBeDisabled();
    });

    await user.click(screen.getByRole("button", { name: "Next track" }));

    await waitFor(() => {
      expect(screen.getByText(trackBLabel)).toBeInTheDocument();
    });

    expect(iframe.getAttribute("src")).toBe(initialSrc);

    await user.click(screen.getByRole("button", { name: "Show video" }));

    expect(screen.getByTestId("fmdReleaseMiniPlayer")).toHaveAttribute(
      "data-video-expanded",
      "true",
    );
    expect(iframe).toHaveAttribute("data-variant", "visible");
    expect(iframe.getAttribute("src")).toBe(initialSrc);
  });

  it("advances the queue when the embed reports playback ended while the document is hidden", async () => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });

    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Next track" }),
      ).not.toBeDisabled();
    });

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    const contentWindow = { postMessage: jest.fn() } as unknown as Window;

    act(() => {
      Object.defineProperty(iframe, "contentWindow", {
        configurable: true,
        value: contentWindow,
      });
    });

    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: JSON.stringify({ event: "onStateChange", info: 2 }),
          origin: "https://www.youtube-nocookie.com",
          source: contentWindow,
        }),
      );
    });

    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: JSON.stringify({ event: "onStateChange", info: 0 }),
          origin: "https://www.youtube-nocookie.com",
          source: contentWindow,
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByText(trackBLabel)).toBeInTheDocument();
    });

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
  });

  it("keeps the video panel open when advancing tracks", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);
    await showDockVideo(user);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Next track" }),
      ).not.toBeDisabled();
    });

    await user.click(screen.getByRole("button", { name: "Next track" }));

    await waitFor(() => {
      expect(screen.getByText(trackBLabel)).toBeInTheDocument();
    });

    expect(screen.getByTestId("fmdReleaseMiniPlayer")).toHaveAttribute(
      "data-video-expanded",
      "true",
    );
    expect(screen.getByTestId("fmdPersistentYoutubeIframe")).toHaveAttribute(
      "data-variant",
      "visible",
    );
  });

  it("advances to the next track from the dock controls", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Next track" }),
      ).not.toBeDisabled();
    });

    await user.click(screen.getByRole("button", { name: "Next track" }));

    await waitFor(() => {
      expect(screen.getByText(trackBLabel)).toBeInTheDocument();
    });
  });

  it("returns to the previous track from the dock controls", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Next track" }),
      ).not.toBeDisabled();
    });

    await user.click(screen.getByRole("button", { name: "Next track" }));

    await waitFor(() => {
      expect(screen.getByText(trackBLabel)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Previous track" }));

    await waitFor(() => {
      expect(screen.getAllByText(trackALabel).length).toBeGreaterThan(0);
    });
  });

  it("when play starts on another release, keeps the persistent iframe mounted and loads the new upload via postMessage", async () => {
    const secondRelease = releaseFactory.withDisplayDefaults({
      instance_id: "instance-100002",
      basic_information: basicInformationFactory.build({
        id: 100002,
        title: "Short EP",
        resource_url: "https://api.discogs.com/releases/100002",
      }),
    });

    po.mockFetchDiscogsRelease(po.releaseDetail, {
      "100002": discogsReleaseJsonFactory.withTracklistAndVideos({
        id: 100002,
        tracklist: [
          discogsTrackFactory.build({
            position: "1",
            title: "Short A",
            duration: "2:00",
            type_: "track",
          }),
        ],
        videos: [
          discogsVideoFactory.youtube({
            description: "Short A",
            duration: 120,
            title: "Short A",
            uri: "https://www.youtube.com/watch?v=def98765432",
          }),
        ],
      }),
    });

    const user = userEvent.setup();

    render(<CrossReleasePlaybackStarter secondRelease={secondRelease} />, {
      wrapper: po.createWrapper(),
    });

    await startPlaybackAndWaitForPlayer(user);

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    const initialSrc = iframe.getAttribute("src");

    expect(initialSrc).toContain("te2jJncBVG4");

    po.mockLoadAndPlayYoutubeVideo.mockClear();

    await user.click(
      screen.getByRole("button", { name: "Start second release" }),
    );

    await waitFor(() => {
      expect(screen.getByText(shortTrackLabel)).toBeInTheDocument();
    });

    expect(screen.getByTestId("fmdPersistentYoutubeIframe")).toBe(iframe);
    expect(iframe.getAttribute("src")).toBe(initialSrc);
    expect(po.mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
      videoId: "def98765432",
    });
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("advances through a queued track added from another release", async () => {
    const secondRelease = releaseFactory.withDisplayDefaults({
      instance_id: "instance-100002",
      basic_information: basicInformationFactory.build({
        id: 100002,
        title: "Short EP",
        resource_url: "https://api.discogs.com/releases/100002",
      }),
    });

    po.mockFetchDiscogsRelease(po.releaseDetail, {
      "100002": discogsReleaseJsonFactory.withTracklistAndVideos({
        id: 100002,
        tracklist: [
          discogsTrackFactory.build({
            position: "1",
            title: "Short A",
            duration: "2:00",
            type_: "track",
          }),
        ],
        videos: [
          discogsVideoFactory.youtube({
            description: "Short A",
            duration: 120,
            title: "Short A",
            uri: "https://www.youtube.com/watch?v=def98765432",
          }),
        ],
      }),
    });

    const user = userEvent.setup();

    render(<QueueAndPlaybackControls secondRelease={secondRelease} />, {
      wrapper: po.createWrapper(),
    });

    await startPlaybackAndWaitForPlayer(user);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Next track" }),
      ).not.toBeDisabled();
    });

    await user.click(
      screen.getByRole("button", { name: "Queue second release" }),
    );

    await user.click(screen.getByRole("button", { name: "Next track" }));

    await waitFor(() => {
      expect(screen.getByText(trackBLabel)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Next track" }));

    await waitFor(() => {
      expect(screen.getByText(shortTrackLabel)).toBeInTheDocument();
      expect(screen.getByTestId("fmdQueueLength")).toHaveTextContent("0");
    });
  });

  it("keeps the dock visible when playback is paused", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    await user.click(screen.getByRole("button", { name: "Pause" }));

    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Stop playback" })).toBeNull();
  });

  it("hides the dock when the playback session ends", async () => {
    const user = userEvent.setup();

    render(<SessionEnder />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    await user.click(screen.getByRole("button", { name: "End session" }));

    expect(screen.queryByTestId("fmdReleaseMiniPlayer")).toBeNull();
    expect(screen.queryByTestId("fmdPersistentYoutubeIframe")).toBeNull();
  });

  it("toggles play and pause from the dock controls", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    await user.click(screen.getByRole("button", { name: "Pause" }));

    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Play" }));

    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("calls onReleaseClick when the cover and title area is clicked", async () => {
    const user = userEvent.setup();
    const onReleaseClick = jest.fn();

    render(<PlaybackStarter />, {
      wrapper: po.createWrapper(onReleaseClick),
    });

    await startPlaybackAndWaitForPlayer(user);

    await user.click(
      screen.getByRole("button", { name: new RegExp(trackALabel) }),
    );

    expect(onReleaseClick).toHaveBeenCalledWith(INSTANCE_ID);
  });

  it("stacks the playback queue above the expanded video panel", async () => {
    const user = userEvent.setup();

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);
    await showDockVideo(user);

    await user.click(
      screen.getByRole("button", { name: /Open playback queue/ }),
    );

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseMiniPlayer")).toHaveAttribute(
        "data-queue-over-video",
        "true",
      );
    });

    const queueDrawer = screen.getByTestId("fmdBottomDrawer");

    expect(queueDrawer.className).toMatch(/queueDrawerOverVideo/);
    expect(queueDrawer.className).toMatch(/queueElevated/);
    expect(screen.getByRole("dialog", { name: "Queue" })).toBeInTheDocument();
  });

  it("when the Add to trigger is clicked once, keeps the root menu open", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    const trigger = screen.getByRole("button", { name: "Add to" });
    await user.click(trigger);

    await screen.findByTestId("fmdReleaseAddToMenu");

    await waitFor(() => {
      expect(trigger).toHaveAttribute("aria-expanded", "true");
    });

    expect(screen.getByTestId("fmdReleaseAddToMenu")).toBeInTheDocument();
  });

  it("portals the crate menu above the playback dock", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    render(<PlaybackStarter />, { wrapper: po.createWrapper() });

    await startPlaybackAndWaitForPlayer(user);

    await user.click(screen.getByRole("button", { name: "Add to" }));

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseAddToMenu")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("menuitem", { name: /Add to crates|Manage crates/i }),
    );

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenu")).toBeInTheDocument();
    });

    expectReleaseCrateMenuAbovePlaybackDock();
  });

  it("adds the playing release to the active crate", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    render(<PlaybackStarter />, {
      wrapper: po.createWrapper(undefined, { submenuOpenOnHover: false }),
    });

    await startPlaybackAndWaitForPlayer(user);

    await user.click(screen.getByRole("button", { name: "Add to" }));

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseAddToMenu")).toBeInTheDocument();
    });

    const cratesSubmenuItem = screen.getByRole("menuitem", {
      name: /Add to crates|Manage crates/i,
    });
    await user.click(cratesSubmenuItem);

    await waitFor(() => {
      expect(cratesSubmenuItem).toHaveAttribute("aria-expanded", "true");
    });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenu")).toBeInTheDocument();
    });

    const crateCheckbox = await screen.findByRole("menuitemcheckbox", {
      name: new RegExp(po.defaultCrateWithCount.name, "i"),
    });
    await user.click(crateCheckbox);

    await waitFor(() => {
      expect(po.mockApi.addReleaseToCrate).toHaveBeenCalled();
    });
  });

  it("removes the playing release from the active crate", async () => {
    po.mockReleaseAlreadyInCrate(po.collectionRelease);

    const user = userEvent.setup({ pointerEventsCheck: 0 });

    render(<PlaybackStarter />, {
      wrapper: po.createWrapper(undefined, { submenuOpenOnHover: false }),
    });

    await startPlaybackAndWaitForPlayer(user);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Add to" })).toBePressed();
    });

    await user.click(screen.getByRole("button", { name: "Add to" }));

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseAddToMenu")).toBeInTheDocument();
    });

    const cratesSubmenuItem = screen.getByRole("menuitem", {
      name: /Add to crates|Manage crates/i,
    });
    await user.click(cratesSubmenuItem);

    await waitFor(() => {
      expect(cratesSubmenuItem).toHaveAttribute("aria-expanded", "true");
    });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenu")).toBeInTheDocument();
    });

    const crateCheckbox = await screen.findByRole("menuitemcheckbox", {
      name: new RegExp(po.defaultCrateWithCount.name, "i"),
    });
    await user.click(crateCheckbox);

    await waitFor(() => {
      expect(po.mockApi.removeReleaseFromCrate).toHaveBeenCalled();
    });
  });
});
