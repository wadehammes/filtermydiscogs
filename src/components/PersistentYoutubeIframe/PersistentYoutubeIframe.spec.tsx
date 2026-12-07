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

  it("imperatively loads the initial video instead of assuming the bootstrap src already played it", () => {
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

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalledWith({
      iframe: expect.any(HTMLIFrameElement),
      videoId: "te2jJncBVG4",
    });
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

    mockLoadAndPlayYoutubeVideo.mockClear();

    await user.click(screen.getByRole("button", { name: "Switch video" }));

    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();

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
