import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { useState } from "react";
import { PersistentYoutubeIframe } from "src/components/PersistentYoutubeIframe/PersistentYoutubeIframe.component";
import { PERSISTENT_YOUTUBE_IFRAME_ID } from "src/components/PersistentYoutubeIframe/persistentYoutubeIframe.constants";
import { GTM_YOUTUBE_IFRAME_INSPECTED_ATTR } from "src/constants/analytics";
import { ReleasePlaybackProvider } from "src/context/releasePlayback.context";
import { getMockedExport } from "src/tests/mocks/getMockedExport";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import type {
  loadAndPlayYoutubeVideo,
  refreshYoutubeEmbedPlayerLayout,
  requestYoutubeEmbedPlaybackSync,
} from "src/utils/postYoutubePlayerCommand";
import { render, screen } from "test-utils";

jest.mock("src/utils/postYoutubePlayerCommand");

const mockLoadAndPlayYoutubeVideo = getMockedExport<
  typeof loadAndPlayYoutubeVideo
>("src/utils/postYoutubePlayerCommand", "loadAndPlayYoutubeVideo");
const mockRefreshYoutubeEmbedPlayerLayout = getMockedExport<
  typeof refreshYoutubeEmbedPlayerLayout
>("src/utils/postYoutubePlayerCommand", "refreshYoutubeEmbedPlayerLayout");
const mockRequestYoutubeEmbedPlaybackSync = getMockedExport<
  typeof requestYoutubeEmbedPlaybackSync
>("src/utils/postYoutubePlayerCommand", "requestYoutubeEmbedPlaybackSync");

const dispatchIframeLoad = (iframe: HTMLElement) => {
  iframe.dispatchEvent(new Event("load"));
};

const createWrapper = () => {
  return ({ children }: { children: ReactNode }) => (
    <TestProviders
      authInitialState={testAuthenticatedAuthState}
      includeCollectionSync={false}
    >
      <ReleasePlaybackProvider>{children}</ReleasePlaybackProvider>
    </TestProviders>
  );
};

const VariantHarness = ({
  initialVariant = "hidden",
  videoId,
}: {
  initialVariant?: "hidden" | "visible";
  videoId: string;
}) => {
  const [variant, setVariant] = useState<"hidden" | "visible">(initialVariant);

  return (
    <>
      <button type="button" onClick={() => setVariant("visible")}>
        Show iframe
      </button>
      <PersistentYoutubeIframe
        videoId={videoId}
        videoTitle="Test video"
        variant={variant}
      />
    </>
  );
};

const LoadingHarness = () => {
  const [isPlaybackVideoLoading, setIsPlaybackVideoLoading] = useState(true);

  return (
    <>
      <button type="button" onClick={() => setIsPlaybackVideoLoading(false)}>
        Clear loading
      </button>
      <PersistentYoutubeIframe
        videoId="te2jJncBVG4"
        videoTitle="Test video"
        variant="visible"
        isPlaybackVideoLoading={isPlaybackVideoLoading}
      />
    </>
  );
};

const AutoplayPropHarness = () => {
  const [autoplay, setAutoplay] = useState(true);

  return (
    <>
      <button type="button" onClick={() => setAutoplay(false)}>
        Drop autoplay prop
      </button>
      <PersistentYoutubeIframe
        autoplay={autoplay}
        videoId="te2jJncBVG4"
        videoTitle="Test video"
        variant="hidden"
      />
    </>
  );
};

const HiddenVideoSwitchHarness = () => {
  const [variant, setVariant] = useState<"hidden" | "visible">("hidden");
  const [videoId, setVideoId] = useState("te2jJncBVG4");

  return (
    <>
      <button type="button" onClick={() => setVideoId("abc12345678")}>
        Switch video
      </button>
      <button type="button" onClick={() => setVariant("visible")}>
        Show iframe
      </button>
      <PersistentYoutubeIframe
        videoId={videoId}
        videoTitle="Test video"
        variant={variant}
      />
    </>
  );
};

const VisibleVideoSwitchHarness = () => {
  const [videoId, setVideoId] = useState("te2jJncBVG4");

  return (
    <>
      <button type="button" onClick={() => setVideoId("abc12345678")}>
        Switch video
      </button>
      <PersistentYoutubeIframe
        videoId={videoId}
        videoTitle="Test video"
        autoplay
        variant="visible"
      />
    </>
  );
};

const DeferredLoadHarness = () => {
  const [videoId, setVideoId] = useState("te2jJncBVG4");
  const [deferVideoLoad, setDeferVideoLoad] = useState(true);

  return (
    <>
      <button type="button" onClick={() => setVideoId("abc12345678")}>
        Switch video
      </button>
      <button type="button" onClick={() => setDeferVideoLoad(false)}>
        Allow load
      </button>
      <PersistentYoutubeIframe
        videoId={videoId}
        videoTitle="Test video"
        deferVideoLoad={deferVideoLoad}
        variant="visible"
      />
    </>
  );
};

const setDocumentVisibilityState = (state: DocumentVisibilityState) => {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
};

describe("PersistentYoutubeIframe", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    setDocumentVisibilityState("visible");
  });

  it("imperatively loads the initial video after iframe load instead of assuming bootstrap src initialized the API", () => {
    render(
      <PersistentYoutubeIframe
        videoId="te2jJncBVG4"
        videoTitle="Test video"
        variant="visible"
      />,
      { wrapper: createWrapper() },
    );

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    expect(iframe).toHaveAttribute("id", PERSISTENT_YOUTUBE_IFRAME_ID);
    expect(iframe).toHaveAttribute(GTM_YOUTUBE_IFRAME_INSPECTED_ATTR, "true");

    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();

    iframe.dispatchEvent(new Event("load"));

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
      videoId: "te2jJncBVG4",
    });
    expect(mockRequestYoutubeEmbedPlaybackSync).toHaveBeenCalledWith(
      expect.any(HTMLIFrameElement),
    );
  });

  it("imperatively loads hidden embeds after iframe load so dock progress and controls stay wired", () => {
    render(
      <PersistentYoutubeIframe
        videoId="te2jJncBVG4"
        videoTitle="Test video"
        variant="hidden"
      />,
      { wrapper: createWrapper() },
    );

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();

    iframe.dispatchEvent(new Event("load"));

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
      videoId: "te2jJncBVG4",
    });
    expect(mockRequestYoutubeEmbedPlaybackSync).toHaveBeenCalledWith(
      expect.any(HTMLIFrameElement),
    );
  });

  it("when autoplay is present on the iframe src, still imperatively loadAndPlay after load so IFrame API progress works", () => {
    render(
      <PersistentYoutubeIframe
        autoplay
        videoId="te2jJncBVG4"
        videoTitle="Test video"
        variant="hidden"
      />,
      { wrapper: createWrapper() },
    );

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    iframe.dispatchEvent(new Event("load"));

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
      videoId: "te2jJncBVG4",
    });
    expect(mockRequestYoutubeEmbedPlaybackSync).toHaveBeenCalledWith(
      expect.any(HTMLIFrameElement),
    );
  });

  it("keeps bootstrap autoplay in iframe src when the autoplay prop drops after mount", async () => {
    const user = userEvent.setup();

    render(<AutoplayPropHarness />, { wrapper: createWrapper() });

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    const initialSrc = iframe.getAttribute("src");

    expect(initialSrc).toContain("autoplay=1");

    await user.click(
      screen.getByRole("button", { name: "Drop autoplay prop" }),
    );

    expect(iframe.getAttribute("src")).toBe(initialSrc);
  });

  it("when the embed document is already complete on subscribe, runs the load handler once", () => {
    const props = {
      videoId: "te2jJncBVG4",
      videoTitle: "Test video",
      variant: "hidden" as const,
    };

    const { rerender } = render(<PersistentYoutubeIframe {...props} />, {
      wrapper: createWrapper(),
    });

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    Object.defineProperty(iframe, "contentDocument", {
      configurable: true,
      value: { readyState: "complete" },
    });

    mockLoadAndPlayYoutubeVideo.mockClear();
    mockRequestYoutubeEmbedPlaybackSync.mockClear();

    rerender(<PersistentYoutubeIframe {...props} />);

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledTimes(1);
    expect(mockRequestYoutubeEmbedPlaybackSync).toHaveBeenCalled();

    dispatchIframeLoad(iframe);

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledTimes(1);
  });

  it("when the load fallback fires before iframe load, a later load event re-syncs progress without reloading the video", () => {
    jest.useFakeTimers();

    try {
      render(
        <PersistentYoutubeIframe
          videoId="te2jJncBVG4"
          videoTitle="Test video"
          variant="hidden"
        />,
        { wrapper: createWrapper() },
      );

      const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
      mockLoadAndPlayYoutubeVideo.mockClear();
      mockRequestYoutubeEmbedPlaybackSync.mockClear();

      jest.advanceTimersByTime(250);

      expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledTimes(1);
      const syncCallsAfterFallback =
        mockRequestYoutubeEmbedPlaybackSync.mock.calls.length;

      dispatchIframeLoad(iframe);

      expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledTimes(1);
      expect(
        mockRequestYoutubeEmbedPlaybackSync.mock.calls.length,
      ).toBeGreaterThan(syncCallsAfterFallback);
    } finally {
      jest.useRealTimers();
    }
  });

  it("refreshes embed layout when the iframe mounts visible so YouTube controls render", () => {
    mockRefreshYoutubeEmbedPlayerLayout.mockClear();

    render(
      <PersistentYoutubeIframe
        videoId="te2jJncBVG4"
        videoTitle="Test video"
        variant="visible"
      />,
      { wrapper: createWrapper() },
    );

    expect(mockRefreshYoutubeEmbedPlayerLayout).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
    });
    expect(mockRequestYoutubeEmbedPlaybackSync).toHaveBeenCalledWith(
      expect.any(HTMLIFrameElement),
    );
  });

  it("refreshes embed layout when dock video loading clears while the panel is visible", async () => {
    const user = userEvent.setup();

    render(<LoadingHarness />, { wrapper: createWrapper() });

    mockRefreshYoutubeEmbedPlayerLayout.mockClear();

    await user.click(screen.getByRole("button", { name: "Clear loading" }));

    expect(mockRefreshYoutubeEmbedPlayerLayout).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
    });
    expect(mockRequestYoutubeEmbedPlaybackSync).toHaveBeenCalledWith(
      expect.any(HTMLIFrameElement),
    );
  });

  it("when the document becomes visible while the panel is visible, refreshes embed layout and syncs playback progress", () => {
    setDocumentVisibilityState("hidden");

    render(
      <PersistentYoutubeIframe
        videoId="te2jJncBVG4"
        videoTitle="Test video"
        variant="visible"
      />,
      { wrapper: createWrapper() },
    );

    mockRefreshYoutubeEmbedPlayerLayout.mockClear();
    mockRequestYoutubeEmbedPlaybackSync.mockClear();

    setDocumentVisibilityState("visible");
    document.dispatchEvent(new Event("visibilitychange"));

    expect(mockRefreshYoutubeEmbedPlayerLayout).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
    });
    expect(mockRequestYoutubeEmbedPlaybackSync).toHaveBeenCalledWith(
      expect.any(HTMLIFrameElement),
    );
  });

  it("does not reload iframe src when opening a hidden panel for the current video", async () => {
    const user = userEvent.setup();

    render(<VariantHarness videoId="te2jJncBVG4" />, {
      wrapper: createWrapper(),
    });

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    const initialSrc = iframe.getAttribute("src");

    expect(initialSrc).toContain("te2jJncBVG4");
    expect(iframe).toHaveAttribute("data-variant", "hidden");

    dispatchIframeLoad(iframe);
    mockLoadAndPlayYoutubeVideo.mockClear();

    await user.click(screen.getByRole("button", { name: "Show iframe" }));

    expect(iframe).toHaveAttribute("data-variant", "visible");
    expect(iframe.getAttribute("src")).toBe(initialSrc);
    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();
  });

  it("loads the next video via postMessage while hidden and refreshes embed layout to keep controls", async () => {
    const user = userEvent.setup();

    render(<HiddenVideoSwitchHarness />, { wrapper: createWrapper() });

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    const initialSrc = iframe.getAttribute("src");

    dispatchIframeLoad(iframe);
    mockLoadAndPlayYoutubeVideo.mockClear();
    mockRefreshYoutubeEmbedPlayerLayout.mockClear();

    await user.click(screen.getByRole("button", { name: "Switch video" }));

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
      videoId: "abc12345678",
    });
    expect(mockRefreshYoutubeEmbedPlayerLayout).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
    });
    expect(iframe.getAttribute("src")).toBe(initialSrc);

    await user.click(screen.getByRole("button", { name: "Show iframe" }));

    expect(iframe).toHaveAttribute("data-variant", "visible");
    expect(iframe.getAttribute("src")).toBe(initialSrc);
    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledTimes(1);
  });

  it("loads the next video via postMessage while visible without reloading iframe src", async () => {
    const user = userEvent.setup();

    render(<VisibleVideoSwitchHarness />, { wrapper: createWrapper() });

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    const initialSrc = iframe.getAttribute("src");

    dispatchIframeLoad(iframe);
    mockLoadAndPlayYoutubeVideo.mockClear();
    mockRefreshYoutubeEmbedPlayerLayout.mockClear();

    await user.click(screen.getByRole("button", { name: "Switch video" }));

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
      videoId: "abc12345678",
    });
    expect(mockRefreshYoutubeEmbedPlayerLayout).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
    });
    expect(iframe.getAttribute("src")).toBe(initialSrc);
  });

  it("refreshes embed layout on load when the panel is already visible", () => {
    render(
      <PersistentYoutubeIframe
        videoId="te2jJncBVG4"
        videoTitle="Test video"
        variant="visible"
      />,
      { wrapper: createWrapper() },
    );

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    iframe.dispatchEvent(new Event("load"));

    expect(mockRefreshYoutubeEmbedPlayerLayout).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
    });
  });

  it("defers loadVideoById until deferVideoLoad is cleared", async () => {
    const user = userEvent.setup();

    render(<DeferredLoadHarness />, { wrapper: createWrapper() });

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    dispatchIframeLoad(iframe);

    mockLoadAndPlayYoutubeVideo.mockClear();

    await user.click(screen.getByRole("button", { name: "Switch video" }));

    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Allow load" }));

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
      videoId: "abc12345678",
    });
  });

  it("when deferVideoLoad was true during iframe load, syncs after defer clears and videoId changes", async () => {
    const user = userEvent.setup();

    render(<DeferredLoadHarness />, { wrapper: createWrapper() });

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    dispatchIframeLoad(iframe);

    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Switch video" }));
    await user.click(screen.getByRole("button", { name: "Allow load" }));

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
      videoId: "abc12345678",
    });
  });

  it("refreshes embed layout when opening the panel after the initial src load", async () => {
    const user = userEvent.setup();

    render(<VariantHarness videoId="te2jJncBVG4" />, {
      wrapper: createWrapper(),
    });

    const iframe = screen.getByTestId("fmdPersistentYoutubeIframe");
    iframe.dispatchEvent(new Event("load"));
    mockRefreshYoutubeEmbedPlayerLayout.mockClear();

    await user.click(screen.getByRole("button", { name: "Show iframe" }));

    expect(mockRefreshYoutubeEmbedPlayerLayout).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
    });
  });
});
