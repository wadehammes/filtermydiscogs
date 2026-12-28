import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { QueryClientProvider } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { discogsReleaseQueryOptions } from "src/hooks/queries/useDiscogsReleaseQuery";
import { useReleasePlaybackYoutubeEmbed } from "src/hooks/useReleasePlaybackYoutubeEmbed.hook";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { getMockedExport } from "src/tests/mocks/getMockedExport";
import { createTestQueryClient } from "src/tests/utils/testQueryClient";
import { definedProps } from "src/utils/definedProps";
import { resetPersistentYoutubeIframeImperativeLoadMark } from "src/utils/persistentYoutubeIframeImperativeLoadMark";
import {
  registerPlaybackDockVolumeRestore,
  registerPlaybackDockVolumeSilence,
  resetPlaybackDockVolumeApplyMemory,
} from "src/utils/playbackDockVolumeReapply";
import { PLAYBACK_EMBED_PROGRESS_THROTTLE_MS } from "src/utils/playbackEmbedProgress";
import {
  EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS,
  initialPlaybackEmbedSessionState,
  PLAYBACK_EMBED_AUDIBLE_SYNC_POLL_MS,
  reducePlaybackEmbedSession,
} from "src/utils/playbackEmbedSession";
import { createQueueItem } from "src/utils/playbackQueue";
import type {
  loadAndPlayYoutubeVideo,
  postYoutubePlayerCommand,
  refreshYoutubeEmbedPlayerLayout,
  requestYoutubeEmbedPlaybackSync,
} from "src/utils/postYoutubePlayerCommand";
import { parseReleaseId } from "src/utils/releaseNotes";
import {
  HIDDEN_TAB_YOUTUBE_PLAYER_STATE_POLL_MS,
  YOUTUBE_PLAYER_STATE_PAUSED,
  YOUTUBE_PLAYER_STATE_PLAYING,
} from "src/utils/youtubeIframeEvents";
import { act, renderHook, waitFor } from "test-utils";

jest.mock("src/utils/postYoutubePlayerCommand");

const mockRequestYoutubeEmbedPlaybackSync = getMockedExport<
  typeof requestYoutubeEmbedPlaybackSync
>("src/utils/postYoutubePlayerCommand", "requestYoutubeEmbedPlaybackSync");
const mockRefreshYoutubeEmbedPlayerLayout = getMockedExport<
  typeof refreshYoutubeEmbedPlayerLayout
>("src/utils/postYoutubePlayerCommand", "refreshYoutubeEmbedPlayerLayout");
const mockLoadAndPlayYoutubeVideo = getMockedExport<
  typeof loadAndPlayYoutubeVideo
>("src/utils/postYoutubePlayerCommand", "loadAndPlayYoutubeVideo");
const mockPostYoutubePlayerCommand = getMockedExport<
  typeof postYoutubePlayerCommand
>("src/utils/postYoutubePlayerCommand", "postYoutubePlayerCommand");

const setEmbedWatchdogVideoIdForSpec = (
  embedSessionRef: { current: typeof initialPlaybackEmbedSessionState },
  videoId: string | null,
) => {
  embedSessionRef.current = reducePlaybackEmbedSession(
    embedSessionRef.current,
    {
      type: "embed/watchdog/sync-target-video",
      videoId,
    },
  );
};

const expectAudibleConfirmSyncedEmbed = (iframe: HTMLIFrameElement) => {
  expect(mockRefreshYoutubeEmbedPlayerLayout.mock.calls).toEqual(
    expect.arrayContaining([[{ iframe }]]),
  );
  expect(mockRequestYoutubeEmbedPlaybackSync.mock.calls).toEqual(
    expect.arrayContaining([[iframe]]),
  );
};

const setDocumentVisibilityState = (state: DocumentVisibilityState) => {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
};

const dispatchYoutubeEmbedReady = ({
  contentWindow,
}: {
  contentWindow: Window;
}) => {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: JSON.stringify({ event: "onReady", info: 1 }),
      origin: "https://www.youtube-nocookie.com",
      source: contentWindow,
    }),
  );
};

const buildHarness = ({
  embedPlaybackConfirmed = false,
  isPaused = false,
  isPlaying = true,
  isPlaybackEmbedMounted = false,
  isPlaybackVideoUiLoading = false,
  onYoutubeEmbedPlaybackError,
  onEmbedPlaybackConfirmed,
  onEmbedInfoDelivery,
  onYoutubeEmbedPlayerReady,
}: {
  embedPlaybackConfirmed?: boolean;
  isPaused?: boolean;
  isPlaying?: boolean;
  isPlaybackEmbedMounted?: boolean;
  isPlaybackVideoUiLoading?: boolean;
  onYoutubeEmbedPlaybackError?: (errorCode: number) => void;
  onEmbedPlaybackConfirmed?: () => void;
  onEmbedInfoDelivery?: (info: {
    currentTime?: number;
    playerState?: number;
  }) => void;
  onYoutubeEmbedPlayerReady?: () => void;
} = {}) => {
  const queryClient = createTestQueryClient();
  const release = releaseFactory.withDisplayDefaults();
  const playbackIframeRef = { current: null as HTMLIFrameElement | null };
  const embedVideoIdRef = { current: null as string | null };
  const lastSyncedActiveVideoIdRef = { current: null as string | null };
  const isPlayingRef = { current: isPlaying };
  const isPausedRef = { current: isPaused };
  const activeVideoIdRef = { current: null as string | null };
  const matchedActiveVideoIdRef = { current: null as string | null };
  const isPlaybackVideoUiLoadingRef = { current: isPlaybackVideoUiLoading };
  const playbackVideoTransitionTargetIdRef = { current: null as string | null };
  const playbackVideoUiLoadingTargetVideoIdRef = {
    current: null as string | null,
  };
  const playbackVideoUiLoadingEmbedLoadStartedAtMsRef = {
    current: null as number | null,
  };
  const playbackVideoUiLoadingCycleStartedAtMsRef = {
    current: null as number | null,
  };
  const playbackEmbedLoadStartedAtMsRef = { current: null as number | null };
  const embedSessionRef = {
    current: {
      ...initialPlaybackEmbedSessionState,
      embedConfirmed: embedPlaybackConfirmed,
    },
  };
  const similarQueueFetchInFlightRef = { current: false };
  const pendingPlayFromGestureRef = { current: false };
  const playFromGestureRetryTimeoutsRef = { current: [] as number[] };
  const lastInfoDeliveryCurrentTimeRef = {
    current: undefined as number | undefined,
  };
  const lastYoutubeEmbedPlayerStateRef = {
    current: undefined as number | undefined,
  };
  const releaseRef = { current: release };
  const tracksRef = { current: [] as never[] };
  const videosRef = { current: [] as never[] };
  const userYoutubeOverridesRef = { current: new Map<string, string>() };
  const setEmbedVideoId = jest.fn();
  const setShouldAutoplayEmbed = jest.fn();
  const setIsPlaybackEmbedMounted = jest.fn();
  const onPlaybackEnded = jest.fn();
  const clearPlaybackVideoUiLoading = jest.fn();
  const beginPlaybackVideoUiLoading = jest.fn(() => {
    isPlaybackVideoUiLoadingRef.current = true;
  });
  const setPlaybackVideoUiLoadingTargetId = jest.fn();
  const dispatchSession = jest.fn();

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const { result } = renderHook(
    () =>
      useReleasePlaybackYoutubeEmbed({
        queryClient,
        dispatchSession,
        refs: {
          playbackIframeRef,
          embedVideoIdRef,
          lastSyncedActiveVideoIdRef,
          isPlayingRef,
          isPausedRef,
          activeVideoIdRef,
          matchedActiveVideoIdRef,
          isPlaybackVideoUiLoadingRef,
          pendingPlayFromGestureRef,
          playbackVideoTransitionTargetIdRef,
          playbackVideoUiLoadingTargetVideoIdRef,
          playbackVideoUiLoadingEmbedLoadStartedAtMsRef,
          playbackVideoUiLoadingCycleStartedAtMsRef,
          playbackEmbedLoadStartedAtMsRef,
          embedSessionRef,
          similarQueueFetchInFlightRef,
          playFromGestureRetryTimeoutsRef,
          lastInfoDeliveryCurrentTimeRef,
          lastYoutubeEmbedPlayerStateRef,
          releaseRef,
          tracksRef,
          videosRef,
        },
        isPlaying,
        isPaused,
        isPlaybackReady: true,
        isPlaybackEmbedMounted,
        isPlaybackVideoUiLoading,
        activeVideoId: null,
        matchedActiveVideoId: null,
        pendingTrackPosition: null,
        pendingPreviewVideoUri: null,
        releaseId: release.basic_information.id ?? null,
        releaseDetailId: release.basic_information.id,
        setEmbedVideoId,
        setShouldAutoplayEmbed,
        setIsPlaybackEmbedMounted,
        clearPlaybackVideoUiLoading,
        beginPlaybackVideoUiLoading,
        setPlaybackVideoUiLoadingTargetId,
        onPlaybackEnded,
        onImperativeEmbedLoadStarted: () => {
          playbackVideoUiLoadingEmbedLoadStartedAtMsRef.current = Date.now();
        },
        userYoutubeOverridesRef,
        ...definedProps({
          onYoutubeEmbedPlaybackError,
          onEmbedPlaybackConfirmed,
          onEmbedInfoDelivery,
          onYoutubeEmbedPlayerReady,
        }),
      }),
    { wrapper },
  );

  return {
    activeVideoIdRef,
    clearPlaybackVideoUiLoading,
    embedSessionRef,
    embedVideoIdRef,
    isPausedRef,
    isPlayingRef,
    isPlaybackVideoUiLoadingRef,
    lastInfoDeliveryCurrentTimeRef,
    lastSyncedActiveVideoIdRef,
    matchedActiveVideoIdRef,
    pendingPlayFromGestureRef,
    playbackIframeRef,
    playbackVideoTransitionTargetIdRef,
    playbackVideoUiLoadingCycleStartedAtMsRef,
    playbackVideoUiLoadingEmbedLoadStartedAtMsRef,
    playbackVideoUiLoadingTargetVideoIdRef,
    queryClient,
    dispatchSession,
    releaseRef,
    result,
    setEmbedVideoId,
    setIsPlaybackEmbedMounted,
  };
};

const dispatchYoutubePlayerState = ({
  contentWindow,
  playerState,
  event = "onStateChange",
}: {
  contentWindow: Window;
  playerState: number;
  event?: "onStateChange" | "infoDelivery";
}) => {
  const data =
    event === "infoDelivery"
      ? JSON.stringify({
          event: "infoDelivery",
          info: { playerState },
        })
      : JSON.stringify({ event: "onStateChange", info: playerState });

  window.dispatchEvent(
    new MessageEvent("message", {
      data,
      origin: "https://www.youtube.com",
      source: contentWindow,
    }),
  );
};

const dispatchYoutubePlayerError = ({
  contentWindow,
  errorCode,
}: {
  contentWindow: Window;
  errorCode: number;
}) => {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: JSON.stringify({ event: "onError", info: errorCode }),
      origin: "https://www.youtube.com",
      source: contentWindow,
    }),
  );
};

const dispatchYoutubeInfoDelivery = ({
  contentWindow,
  currentTime,
  playerState,
}: {
  contentWindow: Window;
  currentTime?: number;
  playerState?: number;
}) => {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: JSON.stringify({
        event: "infoDelivery",
        info: {
          ...(currentTime !== undefined && { currentTime }),
          ...(playerState !== undefined && { playerState }),
        },
      }),
      origin: "https://www.youtube.com",
      source: contentWindow,
    }),
  );
};

describe("useReleasePlaybackYoutubeEmbed", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    jest.mocked(usePathname).mockReturnValue("/");
  });

  afterEach(() => {
    registerPlaybackDockVolumeRestore(() => {});
    registerPlaybackDockVolumeSilence(() => {});
    resetPlaybackDockVolumeApplyMemory();
    resetPersistentYoutubeIframeImperativeLoadMark();
    setDocumentVisibilityState("visible");
    jest.mocked(usePathname).mockReturnValue("/");
    jest.useRealTimers();
  });

  it("syncEmbedForQueueItem commits lastSyncedActiveVideoId when activating a queue row", () => {
    const { lastSyncedActiveVideoIdRef, releaseRef, result, setEmbedVideoId } =
      buildHarness({ isPlaybackEmbedMounted: true });
    const committedVideoId = "commitVid01";
    const release = releaseRef.current;
    Object.assign(release, {
      tracklist: [
        discogsTrackFactory.build({
          position: "A1",
          title: "First",
          type_: "track",
        }),
      ],
      videos: [
        discogsVideoFactory.youtube({
          uri: `https://www.youtube.com/watch?v=${committedVideoId}`,
          title: "First",
        }),
      ],
    });
    const item = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });

    result.current.syncEmbedForQueueItem(item);

    expect(lastSyncedActiveVideoIdRef.current).toBe(committedVideoId);
    expect(setEmbedVideoId).toHaveBeenCalledWith(committedVideoId);
  });

  it("when forceReloadWhenSameUpload reuses the active upload, reloads the embed", () => {
    const {
      activeVideoIdRef,
      embedVideoIdRef,
      lastSyncedActiveVideoIdRef,
      playbackIframeRef,
      releaseRef,
      result,
    } = buildHarness({
      embedPlaybackConfirmed: true,
      isPlaybackEmbedMounted: true,
    });
    const committedVideoId = "commitVid01";
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;
    const release = releaseRef.current;
    Object.assign(release, {
      tracklist: [
        discogsTrackFactory.build({
          position: "A1",
          title: "First",
          type_: "track",
        }),
      ],
      videos: [
        discogsVideoFactory.youtube({
          uri: `https://www.youtube.com/watch?v=${committedVideoId}`,
          title: "First",
        }),
      ],
    });
    const item = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });
    playbackIframeRef.current = iframe;
    lastSyncedActiveVideoIdRef.current = committedVideoId;
    activeVideoIdRef.current = committedVideoId;
    embedVideoIdRef.current = committedVideoId;

    result.current.syncEmbedForQueueItem(item, {
      forceReloadWhenSameUpload: true,
    });

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalled();
    const lastLoadAndPlayCall = mockLoadAndPlayYoutubeVideo.mock.calls.at(-1);

    expect(lastLoadAndPlayCall?.[0]?.iframe).toBe(iframe);
    expect(lastLoadAndPlayCall?.[0]?.videoId).toBe(committedVideoId);
  });

  it("when syncEmbedToVideoId force-reloads, notifies imperative load started before loadAndPlay", () => {
    const {
      embedVideoIdRef,
      playbackIframeRef,
      playbackVideoUiLoadingEmbedLoadStartedAtMsRef,
      result,
    } = buildHarness({
      embedPlaybackConfirmed: true,
      isPlaybackEmbedMounted: true,
    });
    const committedVideoId = "commitVid01";
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;
    playbackIframeRef.current = iframe;
    embedVideoIdRef.current = committedVideoId;
    mockLoadAndPlayYoutubeVideo.mockImplementation(() => {
      expect(
        playbackVideoUiLoadingEmbedLoadStartedAtMsRef.current,
      ).not.toBeNull();
    });

    result.current.syncEmbedToVideoId(committedVideoId, { forceReload: true });

    expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalled();
  });

  it("when forceReloadWhenSameUpload targets a different upload, leaves the load to the persistent iframe", () => {
    const {
      activeVideoIdRef,
      embedVideoIdRef,
      lastSyncedActiveVideoIdRef,
      playbackIframeRef,
      releaseRef,
      result,
    } = buildHarness({
      embedPlaybackConfirmed: true,
      isPlaybackEmbedMounted: true,
    });
    const nextVideoId = "nextVid0001";
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;
    const release = releaseRef.current;
    Object.assign(release, {
      tracklist: [
        discogsTrackFactory.build({
          position: "B1",
          title: "Second",
          type_: "track",
        }),
      ],
      videos: [
        discogsVideoFactory.youtube({
          uri: `https://www.youtube.com/watch?v=${nextVideoId}`,
          title: "Second",
        }),
      ],
    });
    const item = createQueueItem({
      release,
      trackPosition: "B1",
      trackTitle: "Second",
    });
    playbackIframeRef.current = iframe;
    lastSyncedActiveVideoIdRef.current = "commitVid01";
    activeVideoIdRef.current = "commitVid01";
    embedVideoIdRef.current = "commitVid01";

    result.current.syncEmbedForQueueItem(item, {
      forceReloadWhenSameUpload: true,
    });

    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();
  });

  it("when forceReloadWhenSameUpload sees a prefetched next upload, leaves the load to the persistent iframe", () => {
    const {
      embedVideoIdRef,
      lastSyncedActiveVideoIdRef,
      playbackIframeRef,
      releaseRef,
      result,
    } = buildHarness({
      embedPlaybackConfirmed: true,
      isPlaybackEmbedMounted: true,
    });
    const playingVideoId = "commitVid01";
    const nextVideoId = "nextVid0001";
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;
    const release = releaseRef.current;
    Object.assign(release, {
      tracklist: [
        discogsTrackFactory.build({
          position: "B1",
          title: "Second",
          type_: "track",
        }),
      ],
      videos: [
        discogsVideoFactory.youtube({
          uri: `https://www.youtube.com/watch?v=${nextVideoId}`,
          title: "Second",
        }),
      ],
    });
    const item = createQueueItem({
      release,
      trackPosition: "B1",
      trackTitle: "Second",
    });
    playbackIframeRef.current = iframe;
    lastSyncedActiveVideoIdRef.current = playingVideoId;
    embedVideoIdRef.current = nextVideoId;

    result.current.syncEmbedForQueueItem(item, {
      forceReloadWhenSameUpload: true,
    });

    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();
  });

  it("prefetchQueueItemEmbed warms the embed without advancing lastSyncedActiveVideoId", async () => {
    jest.useRealTimers();
    const {
      embedVideoIdRef,
      lastSyncedActiveVideoIdRef,
      queryClient,
      releaseRef,
      result,
      setEmbedVideoId,
    } = buildHarness({ isPlaybackEmbedMounted: true });

    const release = releaseRef.current;
    const releaseId = String(release.basic_information.id ?? 1);
    const playingVideoId = "abc12345678";
    const prefetchVideoId = "xyz98765432";

    embedVideoIdRef.current = playingVideoId;
    lastSyncedActiveVideoIdRef.current = playingVideoId;

    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: Number(releaseId),
      tracklist: [
        discogsTrackFactory.build({
          position: "A1",
          title: "First",
          type_: "track",
        }),
        discogsTrackFactory.build({
          position: "A2",
          title: "Second",
          type_: "track",
        }),
      ],
      videos: [
        discogsVideoFactory.youtube({
          uri: `https://www.youtube.com/watch?v=${playingVideoId}`,
          title: "First",
        }),
        discogsVideoFactory.youtube({
          uri: `https://www.youtube.com/watch?v=${prefetchVideoId}`,
          title: "Second",
        }),
      ],
    });

    queryClient.setQueryData(
      discogsReleaseQueryOptions(releaseId).queryKey,
      detail,
    );
    jest.spyOn(queryClient, "fetchQuery").mockResolvedValue(detail);

    const queueItem = createQueueItem({
      release,
      trackPosition: "A2",
      trackTitle: "Second",
    });

    act(() => {
      result.current.prefetchQueueItemEmbed(queueItem);
    });

    await waitFor(() => {
      expect(setEmbedVideoId).toHaveBeenCalledWith(prefetchVideoId);
    });

    expect(lastSyncedActiveVideoIdRef.current).toBe(playingVideoId);
  });

  it("when prefetch resolves the playing upload after a pending same-upload queue advance, force-reloads the embed", async () => {
    jest.useRealTimers();
    const {
      embedVideoIdRef,
      lastSyncedActiveVideoIdRef,
      playbackIframeRef,
      queryClient,
      releaseRef,
      result,
    } = buildHarness({
      embedPlaybackConfirmed: true,
      isPlaybackEmbedMounted: true,
    });

    const release = releaseRef.current;
    const releaseId = String(release.basic_information.id ?? 1);
    const playingVideoId = "abc12345678";
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;

    playbackIframeRef.current = iframe;
    embedVideoIdRef.current = playingVideoId;
    lastSyncedActiveVideoIdRef.current = playingVideoId;

    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: Number(releaseId),
      tracklist: [
        discogsTrackFactory.build({
          position: "A1",
          title: "First",
          type_: "track",
        }),
      ],
      videos: [
        discogsVideoFactory.youtube({
          uri: `https://www.youtube.com/watch?v=${playingVideoId}`,
          title: "First",
        }),
      ],
    });

    queryClient.setQueryData(
      discogsReleaseQueryOptions(releaseId).queryKey,
      detail,
    );
    jest.spyOn(queryClient, "fetchQuery").mockResolvedValue(detail);

    const queueItem = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });

    act(() => {
      result.current.prefetchQueueItemEmbed(queueItem, {
        forceReloadWhenSameUpload: true,
      });
    });

    await waitFor(() => {
      expect(mockLoadAndPlayYoutubeVideo).toHaveBeenCalled();
    });
    const lastLoadAndPlayCall = mockLoadAndPlayYoutubeVideo.mock.calls.at(-1);

    expect(lastLoadAndPlayCall?.[0]?.iframe).toBe(iframe);
    expect(lastLoadAndPlayCall?.[0]?.videoId).toBe(playingVideoId);
    expect(lastSyncedActiveVideoIdRef.current).toBe(playingVideoId);
  });

  it("when the route is a public share page, resolves a queue embed from the publicShare release-detail cache", () => {
    jest.useRealTimers();
    jest.mocked(usePathname).mockReturnValue("/crate/demo");

    const { queryClient, releaseRef, result } = buildHarness();
    const release = releaseFactory.withDisplayDefaults({
      instance_id: "queued-public-share",
      basic_information: releaseRef.current.basic_information,
    });
    const releaseId = String(parseReleaseId(release) ?? 1);
    const videoId = "pubshare123";
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: Number(releaseId),
      tracklist: [
        discogsTrackFactory.build({
          position: "A1",
          title: "First",
          type_: "track",
        }),
      ],
      videos: [
        discogsVideoFactory.youtube({
          uri: `https://www.youtube.com/watch?v=${videoId}`,
          title: "First",
        }),
      ],
    });

    queryClient.setQueryData(
      discogsReleaseQueryOptions(releaseId, { publicShare: true }).queryKey,
      detail,
    );

    const queueItem = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });

    expect(result.current.resolveQueueItemEmbedVideoId(queueItem)).toBe(
      videoId,
    );
  });

  it("when the route is a public share page, prefetches queue embed detail with publicShare", async () => {
    jest.useRealTimers();
    jest.mocked(usePathname).mockReturnValue("/release/900001");

    const { queryClient, releaseRef, result } = buildHarness({
      isPlaybackEmbedMounted: true,
    });
    const release = releaseRef.current;
    const releaseId = String(parseReleaseId(release) ?? 1);
    const fetchQuery = jest.spyOn(queryClient, "fetchQuery").mockResolvedValue(
      discogsReleaseJsonFactory.withTracklistAndVideos({
        id: Number(releaseId),
      }),
    );

    act(() => {
      result.current.prefetchQueueItemEmbed(
        createQueueItem({
          release,
          trackPosition: "A1",
          trackTitle: "First",
        }),
      );
    });

    await waitFor(() => {
      expect(fetchQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          queryKey: discogsReleaseQueryOptions(releaseId, { publicShare: true })
            .queryKey,
        }),
      );
    });
  });

  it("when the listener commits an upload id before the dock iframe exists, does not mute dock volume or loadAndPlay early", () => {
    const silencePlaybackDockVolume = jest.fn();
    registerPlaybackDockVolumeSilence(silencePlaybackDockVolume);
    const {
      embedVideoIdRef,
      pendingPlayFromGestureRef,
      result,
      setEmbedVideoId,
    } = buildHarness({ isPaused: false });

    result.current.syncEmbedToVideoId("embed-video-id");

    expect(setEmbedVideoId).toHaveBeenCalledWith("embed-video-id");
    expect(embedVideoIdRef.current).toBe("embed-video-id");
    expect(pendingPlayFromGestureRef.current).toBe(false);
    expect(silencePlaybackDockVolume).not.toHaveBeenCalled();
    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();
  });

  it("syncEmbedToVideoId does not request gesture unlock when the youtube video id is unchanged and embed playback is confirmed", () => {
    const { embedVideoIdRef, pendingPlayFromGestureRef, result } = buildHarness(
      {
        embedPlaybackConfirmed: true,
        isPlaybackEmbedMounted: true,
      },
    );
    embedVideoIdRef.current = "same-video-id";

    result.current.syncEmbedToVideoId("same-video-id");

    expect(pendingPlayFromGestureRef.current).toBe(false);
    expect(mockRequestYoutubeEmbedPlaybackSync).not.toHaveBeenCalled();
  });

  it("syncEmbedToVideoId keeps gesture pending and syncs embed state when the youtube video id is unchanged but embed playback is still unconfirmed", () => {
    const {
      embedVideoIdRef,
      pendingPlayFromGestureRef,
      playbackIframeRef,
      result,
    } = buildHarness({
      embedPlaybackConfirmed: false,
      isPlaybackEmbedMounted: true,
    });
    playbackIframeRef.current = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;
    embedVideoIdRef.current = "same-video-id";
    pendingPlayFromGestureRef.current = true;

    result.current.syncEmbedToVideoId("same-video-id");

    expect(pendingPlayFromGestureRef.current).toBe(true);
    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();
    expect(mockRequestYoutubeEmbedPlaybackSync).toHaveBeenCalled();
  });

  it("syncEmbedToVideoId does not clear pendingPlayFromGesture on same video when the persistent iframe is not mounted yet", () => {
    const { embedVideoIdRef, pendingPlayFromGestureRef, result } = buildHarness(
      {
        isPlaybackEmbedMounted: false,
      },
    );
    embedVideoIdRef.current = "same-video-id";
    pendingPlayFromGestureRef.current = true;

    result.current.syncEmbedToVideoId("same-video-id");

    expect(embedVideoIdRef.current).toBe("same-video-id");
    expect(pendingPlayFromGestureRef.current).toBe(true);
    expect(mockLoadAndPlayYoutubeVideo).not.toHaveBeenCalled();
  });

  it("syncEmbedToVideoId only updates embed state when the persistent iframe owns postMessage loads", () => {
    const silencePlaybackDockVolume = jest.fn();
    registerPlaybackDockVolumeSilence(silencePlaybackDockVolume);
    const {
      embedVideoIdRef,
      pendingPlayFromGestureRef,
      playbackIframeRef,
      result,
      setEmbedVideoId,
    } = buildHarness({ isPlaybackEmbedMounted: true });
    playbackIframeRef.current = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;

    result.current.syncEmbedToVideoId("next-video-id");

    expect(setEmbedVideoId).toHaveBeenCalledWith("next-video-id");
    expect(embedVideoIdRef.current).toBe("next-video-id");
    expect(pendingPlayFromGestureRef.current).toBe(false);
    expect(silencePlaybackDockVolume).toHaveBeenCalledTimes(1);
  });

  it("applies the remembered dock volume on the first playing state change for the current video", () => {
    const restorePlaybackDockVolume = jest.fn();
    const silencePlaybackDockVolume = jest.fn();
    registerPlaybackDockVolumeRestore(restorePlaybackDockVolume);
    registerPlaybackDockVolumeSilence(silencePlaybackDockVolume);
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const {
      embedVideoIdRef,
      pendingPlayFromGestureRef,
      playbackIframeRef,
      result,
    } = buildHarness({
      isPaused: false,
      isPlaybackEmbedMounted: false,
    });

    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;

    result.current.syncEmbedToVideoId("embed-video-id");

    expect(silencePlaybackDockVolume).toHaveBeenCalledTimes(1);
    expect(restorePlaybackDockVolume).not.toHaveBeenCalled();

    pendingPlayFromGestureRef.current = false;

    dispatchYoutubeInfoDelivery({
      contentWindow,
      currentTime: 4,
      playerState: 1,
    });

    expect(silencePlaybackDockVolume).toHaveBeenCalledTimes(2);
    expect(restorePlaybackDockVolume).not.toHaveBeenCalled();

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    expect(silencePlaybackDockVolume).toHaveBeenCalledTimes(3);
    expect(restorePlaybackDockVolume).toHaveBeenCalledTimes(1);
    expect(embedVideoIdRef.current).toBe("embed-video-id");

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    expect(silencePlaybackDockVolume).toHaveBeenCalledTimes(3);
    expect(restorePlaybackDockVolume).toHaveBeenCalledTimes(1);
  });

  it("registerPlaybackIframe clears the iframe ref when the embed unmounts", () => {
    const { playbackIframeRef, result } = buildHarness();
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;

    result.current.registerPlaybackIframe(iframe);
    result.current.registerPlaybackIframe(null);

    expect(playbackIframeRef.current).toBeNull();
  });

  it("registerPlaybackIframe marks the embed mounted and enables listening", () => {
    const { result, setIsPlaybackEmbedMounted } = buildHarness();
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;

    result.current.registerPlaybackIframe(iframe);

    expect(setIsPlaybackEmbedMounted).toHaveBeenCalledWith(true);
    expect(iframe.contentWindow?.postMessage).toHaveBeenCalled();
  });

  it("when registerPlaybackIframe runs during active transport, refreshes layout and requests playback sync", () => {
    const postMessage = jest.fn();
    const iframe = {
      contentWindow: { postMessage },
    } as unknown as HTMLIFrameElement;
    const { result } = buildHarness({
      isPaused: false,
      isPlaying: true,
    });

    result.current.registerPlaybackIframe(iframe);

    expectAudibleConfirmSyncedEmbed(iframe);
  });

  it("when registerPlaybackIframe runs while transport is paused, does not request layout or playback sync", () => {
    const postMessage = jest.fn();
    const iframe = {
      contentWindow: { postMessage },
    } as unknown as HTMLIFrameElement;
    const { result } = buildHarness({
      isPaused: true,
      isPlaying: true,
    });

    result.current.registerPlaybackIframe(iframe);

    const commands = postMessage.mock.calls.map((call) => {
      const payload = JSON.parse(String(call[0])) as { func?: string };

      return payload.func;
    });

    expect(commands).not.toEqual(
      expect.arrayContaining([
        "setSize",
        "getPlayerState",
        "getCurrentTime",
        "getDuration",
      ]),
    );
  });

  it("when notifyPlaybackIframeLoaded runs, refreshes layout and requests playback sync", () => {
    const postMessage = jest.fn();
    const iframe = {
      contentWindow: { postMessage },
    } as unknown as HTMLIFrameElement;
    const { playbackIframeRef, result } = buildHarness();

    playbackIframeRef.current = iframe;
    postMessage.mockClear();

    result.current.notifyPlaybackIframeLoaded();

    expectAudibleConfirmSyncedEmbed(iframe);
  });

  it("forwards infoDelivery payloads to onEmbedInfoDelivery", () => {
    const onEmbedInfoDelivery = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const { playbackIframeRef } = buildHarness({ onEmbedInfoDelivery });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;

    dispatchYoutubeInfoDelivery({
      contentWindow,
      currentTime: 12,
      playerState: 1,
    });

    expect(onEmbedInfoDelivery).toHaveBeenCalledWith(
      expect.objectContaining({ currentTime: 12, playerState: 1 }),
    );
  });

  it("forwards YouTube onError messages to the playback error handler", () => {
    const onYoutubeEmbedPlaybackError = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const { playbackIframeRef } = buildHarness({ onYoutubeEmbedPlaybackError });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;

    dispatchYoutubePlayerError({ contentWindow, errorCode: 100 });

    expect(onYoutubeEmbedPlaybackError).toHaveBeenCalledWith(100);
  });

  it("ignores non-terminal onError during track-switch grace while video UI loading", () => {
    const onYoutubeEmbedPlaybackError = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const { isPlaybackVideoUiLoadingRef, playbackIframeRef, result } =
      buildHarness({
        onYoutubeEmbedPlaybackError,
      });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;

    result.current.notifyImperativeEmbedLoadStarted();
    dispatchYoutubePlayerError({ contentWindow, errorCode: 5 });

    expect(onYoutubeEmbedPlaybackError).not.toHaveBeenCalled();
  });

  it("ignores terminal onError during track-switch grace while video UI loading", () => {
    const onYoutubeEmbedPlaybackError = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const { isPlaybackVideoUiLoadingRef, playbackIframeRef, result } =
      buildHarness({
        onYoutubeEmbedPlaybackError,
      });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;

    result.current.notifyImperativeEmbedLoadStarted();
    dispatchYoutubePlayerError({ contentWindow, errorCode: 101 });

    expect(onYoutubeEmbedPlaybackError).not.toHaveBeenCalled();
  });

  it("forwards onError during track-switch grace when upload switch UI is not active", () => {
    const onYoutubeEmbedPlaybackError = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const { playbackIframeRef, result } = buildHarness({
      onYoutubeEmbedPlaybackError,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;

    result.current.notifyImperativeEmbedLoadStarted();
    dispatchYoutubePlayerError({ contentWindow, errorCode: 100 });

    expect(onYoutubeEmbedPlaybackError).toHaveBeenCalledWith(100);
  });

  it("clears video UI loading on PLAYING when embed video id matches the watchdog video but not the loading target", () => {
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const {
      activeVideoIdRef,
      clearPlaybackVideoUiLoading,
      embedSessionRef,
      embedVideoIdRef,
      isPlaybackVideoUiLoadingRef,
      playbackIframeRef,
      playbackVideoUiLoadingTargetVideoIdRef,
      result,
    } = buildHarness({
      onEmbedPlaybackConfirmed,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;
    playbackVideoUiLoadingTargetVideoIdRef.current = "stale-target-id";
    setEmbedWatchdogVideoIdForSpec(embedSessionRef, "next-video-id");
    activeVideoIdRef.current = "prev-video-id";
    embedVideoIdRef.current = "next-video-id";

    result.current.notifyImperativeEmbedLoadStarted();

    act(() => {
      jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    });

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    expect(clearPlaybackVideoUiLoading).toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).toHaveBeenCalled();
  });

  it("clears video UI loading on PLAYING when only the video UI loading cycle started without imperative load", () => {
    jest.useFakeTimers();
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const {
      clearPlaybackVideoUiLoading,
      embedSessionRef,
      embedVideoIdRef,
      isPlaybackVideoUiLoadingRef,
      playbackIframeRef,
      playbackVideoUiLoadingCycleStartedAtMsRef,
    } = buildHarness({
      onEmbedPlaybackConfirmed,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;
    playbackVideoUiLoadingCycleStartedAtMsRef.current = Date.now();
    embedVideoIdRef.current = "next-video-id";
    setEmbedWatchdogVideoIdForSpec(embedSessionRef, "next-video-id");

    act(() => {
      jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    });

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    expect(clearPlaybackVideoUiLoading).toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("clears video UI loading on PLAYING when embed video id matches the loading target before activeVideoId catches up", () => {
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const {
      activeVideoIdRef,
      clearPlaybackVideoUiLoading,
      embedVideoIdRef,
      isPlaybackVideoUiLoadingRef,
      playbackIframeRef,
      playbackVideoUiLoadingTargetVideoIdRef,
      result,
    } = buildHarness({
      onEmbedPlaybackConfirmed,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;
    playbackVideoUiLoadingTargetVideoIdRef.current = "next-video-id";
    activeVideoIdRef.current = "prev-video-id";
    embedVideoIdRef.current = "next-video-id";

    result.current.notifyImperativeEmbedLoadStarted();

    act(() => {
      jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    });

    mockRefreshYoutubeEmbedPlayerLayout.mockClear();
    mockRequestYoutubeEmbedPlaybackSync.mockClear();

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    expect(clearPlaybackVideoUiLoading).toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).toHaveBeenCalled();
    expectAudibleConfirmSyncedEmbed(
      playbackIframeRef.current as HTMLIFrameElement,
    );
  });

  it("when infoDelivery shows progress while video UI loading ids are misaligned, confirms embed playback", () => {
    jest.useFakeTimers();
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const {
      activeVideoIdRef,
      clearPlaybackVideoUiLoading,
      embedSessionRef,
      embedVideoIdRef,
      isPlaybackVideoUiLoadingRef,
      playbackIframeRef,
      playbackVideoUiLoadingTargetVideoIdRef,
      result,
    } = buildHarness({
      onEmbedPlaybackConfirmed,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;
    playbackVideoUiLoadingTargetVideoIdRef.current = "next-video-id";
    activeVideoIdRef.current = "prev-video-id";
    embedVideoIdRef.current = "prev-video-id";
    setEmbedWatchdogVideoIdForSpec(embedSessionRef, null);

    result.current.notifyImperativeEmbedLoadStarted();

    act(() => {
      jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    });

    mockRefreshYoutubeEmbedPlayerLayout.mockClear();
    mockRequestYoutubeEmbedPlaybackSync.mockClear();

    dispatchYoutubeInfoDelivery({ contentWindow, currentTime: 12.4 });

    expect(clearPlaybackVideoUiLoading).toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).toHaveBeenCalled();
    expectAudibleConfirmSyncedEmbed(
      playbackIframeRef.current as HTMLIFrameElement,
    );
    jest.useRealTimers();
  });

  it("ignores stale PLAYING while video UI loading until imperative embed load starts", () => {
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const {
      activeVideoIdRef,
      clearPlaybackVideoUiLoading,
      isPlaybackVideoUiLoadingRef,
      pendingPlayFromGestureRef,
      playbackIframeRef,
      playbackVideoUiLoadingTargetVideoIdRef,
      result,
    } = buildHarness();
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;
    playbackVideoUiLoadingTargetVideoIdRef.current = "next-video-id";
    activeVideoIdRef.current = "next-video-id";
    pendingPlayFromGestureRef.current = true;

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    expect(clearPlaybackVideoUiLoading).not.toHaveBeenCalled();
    expect(pendingPlayFromGestureRef.current).toBe(true);

    result.current.notifyImperativeEmbedLoadStarted();

    expect(pendingPlayFromGestureRef.current).toBe(true);

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    expect(clearPlaybackVideoUiLoading).not.toHaveBeenCalled();
    expect(pendingPlayFromGestureRef.current).toBe(true);

    act(() => {
      jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    });

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    expect(clearPlaybackVideoUiLoading).toHaveBeenCalled();
    expect(pendingPlayFromGestureRef.current).toBe(false);
  });

  it("confirms playback via infoDelivery after sync when early PLAYING was ignored", () => {
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const {
      activeVideoIdRef,
      clearPlaybackVideoUiLoading,
      embedVideoIdRef,
      isPlaybackVideoUiLoadingRef,
      playbackIframeRef,
      playbackVideoUiLoadingTargetVideoIdRef,
      result,
    } = buildHarness({
      onEmbedPlaybackConfirmed,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;
    playbackVideoUiLoadingTargetVideoIdRef.current = "next-video-id";
    activeVideoIdRef.current = "next-video-id";
    embedVideoIdRef.current = "next-video-id";

    result.current.notifyImperativeEmbedLoadStarted();

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    expect(clearPlaybackVideoUiLoading).not.toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    });

    dispatchYoutubePlayerState({
      contentWindow,
      playerState: 1,
      event: "infoDelivery",
    });

    expect(clearPlaybackVideoUiLoading).toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).toHaveBeenCalled();
  });

  it("confirms embed playback immediately on PLAYING when video UI is not loading via tryAllowAudibleEmbedPlaybackConfirm", () => {
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const { isPlaybackVideoUiLoadingRef, playbackIframeRef } = buildHarness({
      onEmbedPlaybackConfirmed,
      isPlaybackVideoUiLoading: false,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = false;

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    expect(onEmbedPlaybackConfirmed).toHaveBeenCalled();
  });

  it("when confirming on PLAYING without infoDelivery currentTime, schedules follow-up embed progress sync", () => {
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const iframe = { contentWindow } as HTMLIFrameElement;
    const {
      activeVideoIdRef,
      clearPlaybackVideoUiLoading,
      embedVideoIdRef,
      isPlaybackVideoUiLoadingRef,
      playbackIframeRef,
      playbackVideoUiLoadingTargetVideoIdRef,
      result,
    } = buildHarness({
      onEmbedPlaybackConfirmed,
      isPlaybackVideoUiLoading: true,
    });
    playbackIframeRef.current = iframe;
    isPlaybackVideoUiLoadingRef.current = true;
    playbackVideoUiLoadingTargetVideoIdRef.current = "next-video-id";
    activeVideoIdRef.current = "next-video-id";
    embedVideoIdRef.current = "next-video-id";

    result.current.notifyImperativeEmbedLoadStarted();

    act(() => {
      jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    });

    mockRequestYoutubeEmbedPlaybackSync.mockClear();

    dispatchYoutubeInfoDelivery({
      contentWindow,
      playerState: YOUTUBE_PLAYER_STATE_PLAYING,
    });

    expect(clearPlaybackVideoUiLoading).toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).toHaveBeenCalled();
    expect(mockRequestYoutubeEmbedPlaybackSync.mock.calls[0]?.[0]).toBe(iframe);

    const syncCallsRightAfterConfirm =
      mockRequestYoutubeEmbedPlaybackSync.mock.calls.length;
    expect(syncCallsRightAfterConfirm).toBe(1);

    act(() => {
      jest.runOnlyPendingTimers();
    });
    expect(
      mockRequestYoutubeEmbedPlaybackSync.mock.calls.length,
    ).toBeGreaterThan(syncCallsRightAfterConfirm);
  });

  it("when video UI loading ids are misaligned, tryAllowAudibleEmbedPlaybackConfirm blocks PLAYING confirm", () => {
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const loadStartedAt = 5000;
    const {
      isPlaybackVideoUiLoadingRef,
      playbackIframeRef,
      playbackVideoUiLoadingEmbedLoadStartedAtMsRef,
      playbackVideoUiLoadingCycleStartedAtMsRef,
      playbackVideoUiLoadingTargetVideoIdRef,
      embedSessionRef,
      embedVideoIdRef,
    } = buildHarness({
      onEmbedPlaybackConfirmed,
      isPlaybackVideoUiLoading: true,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;
    playbackVideoUiLoadingEmbedLoadStartedAtMsRef.current = loadStartedAt;
    playbackVideoUiLoadingCycleStartedAtMsRef.current = loadStartedAt;
    playbackVideoUiLoadingTargetVideoIdRef.current = "target-video";
    embedVideoIdRef.current = "other-video";
    setEmbedWatchdogVideoIdForSpec(embedSessionRef, "target-video");

    jest.useFakeTimers();
    jest.setSystemTime(loadStartedAt);

    dispatchYoutubePlayerState({ contentWindow, playerState: 1 });

    jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);

    expect(onEmbedPlaybackConfirmed).not.toHaveBeenCalled();

    jest.useRealTimers();
  });

  it("when YouTube posts onReady, invokes onYoutubeEmbedPlayerReady", () => {
    const onYoutubeEmbedPlayerReady = jest.fn();
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const { playbackIframeRef } = buildHarness({
      onYoutubeEmbedPlayerReady,
      onEmbedPlaybackConfirmed,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;

    dispatchYoutubeEmbedReady({ contentWindow });

    expect(onYoutubeEmbedPlayerReady).toHaveBeenCalledTimes(1);
    expect(onEmbedPlaybackConfirmed).not.toHaveBeenCalled();
  });

  it("when onYoutubeEmbedPlayerReady changes, onReady invokes the latest callback", () => {
    const firstReady = jest.fn();
    const secondReady = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const playbackIframeRef = { current: null as HTMLIFrameElement | null };
    const queryClient = createTestQueryClient();
    const release = releaseFactory.withDisplayDefaults();
    const releaseId = release.basic_information.id ?? 1;
    const userYoutubeOverridesRef = { current: new Map<string, string>() };
    const releaseRef = { current: release };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { rerender } = renderHook(
      ({
        onYoutubeEmbedPlayerReady,
      }: {
        onYoutubeEmbedPlayerReady: () => void;
      }) =>
        useReleasePlaybackYoutubeEmbed({
          queryClient,
          dispatchSession: jest.fn(),
          refs: {
            playbackIframeRef,
            embedVideoIdRef: { current: null },
            lastSyncedActiveVideoIdRef: { current: null },
            isPlayingRef: { current: true },
            isPausedRef: { current: false },
            activeVideoIdRef: { current: null },
            matchedActiveVideoIdRef: { current: null },
            isPlaybackVideoUiLoadingRef: { current: false },
            pendingPlayFromGestureRef: { current: false },
            playbackVideoTransitionTargetIdRef: { current: null },
            playbackVideoUiLoadingTargetVideoIdRef: { current: null },
            playbackVideoUiLoadingEmbedLoadStartedAtMsRef: { current: null },
            playbackVideoUiLoadingCycleStartedAtMsRef: { current: null },
            playbackEmbedLoadStartedAtMsRef: { current: null },
            embedSessionRef: {
              current: initialPlaybackEmbedSessionState,
            },
            similarQueueFetchInFlightRef: { current: false },
            playFromGestureRetryTimeoutsRef: { current: [] as number[] },
            lastInfoDeliveryCurrentTimeRef: { current: undefined },
            lastYoutubeEmbedPlayerStateRef: { current: undefined },
            releaseRef,
            tracksRef: { current: [] as never[] },
            videosRef: { current: [] as never[] },
          },
          isPlaying: true,
          isPaused: false,
          isPlaybackReady: true,
          isPlaybackEmbedMounted: false,
          isPlaybackVideoUiLoading: false,
          activeVideoId: null,
          matchedActiveVideoId: null,
          pendingTrackPosition: null,
          pendingPreviewVideoUri: null,
          releaseId,
          releaseDetailId: releaseId,
          setEmbedVideoId: jest.fn(),
          setShouldAutoplayEmbed: jest.fn(),
          setIsPlaybackEmbedMounted: jest.fn(),
          clearPlaybackVideoUiLoading: jest.fn(),
          beginPlaybackVideoUiLoading: jest.fn(),
          setPlaybackVideoUiLoadingTargetId: jest.fn(),
          onPlaybackEnded: jest.fn(),
          onYoutubeEmbedPlayerReady,
          userYoutubeOverridesRef,
        }),
      {
        wrapper,
        initialProps: { onYoutubeEmbedPlayerReady: firstReady },
      },
    );

    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;

    dispatchYoutubeEmbedReady({ contentWindow });
    expect(firstReady).toHaveBeenCalledTimes(1);
    expect(secondReady).not.toHaveBeenCalled();

    firstReady.mockClear();
    rerender({ onYoutubeEmbedPlayerReady: secondReady });
    dispatchYoutubeEmbedReady({ contentWindow });
    expect(firstReady).not.toHaveBeenCalled();
    expect(secondReady).toHaveBeenCalledTimes(1);
  });

  it("when isPlaying is true but isPlayingRef lags, infoDelivery confirms embed playback via playback intent transport", () => {
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const {
      clearPlaybackVideoUiLoading,
      isPlayingRef,
      isPlaybackVideoUiLoadingRef,
      playbackIframeRef,
      result,
    } = buildHarness({
      onEmbedPlaybackConfirmed,
      isPlaying: true,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;
    isPlayingRef.current = false;

    result.current.notifyImperativeEmbedLoadStarted();

    act(() => {
      jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    });

    dispatchYoutubeInfoDelivery({ contentWindow, currentTime: 0.25 });

    expect(clearPlaybackVideoUiLoading).toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).toHaveBeenCalled();
  });

  it("when pendingPlayFromGesture is set, infoDelivery confirms embed playback after the load gate", () => {
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const {
      clearPlaybackVideoUiLoading,
      isPlayingRef,
      isPlaybackVideoUiLoadingRef,
      pendingPlayFromGestureRef,
      playbackIframeRef,
      result,
    } = buildHarness({
      onEmbedPlaybackConfirmed,
      isPlaying: false,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;
    isPlayingRef.current = false;
    pendingPlayFromGestureRef.current = true;

    result.current.notifyImperativeEmbedLoadStarted();

    act(() => {
      jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    });

    dispatchYoutubeInfoDelivery({ contentWindow, currentTime: 0.25 });

    expect(clearPlaybackVideoUiLoading).toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).toHaveBeenCalled();
  });

  it("confirms playback from infoDelivery currentTime through the shared embed confirm gate", () => {
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const {
      clearPlaybackVideoUiLoading,
      isPlaybackVideoUiLoadingRef,
      playbackIframeRef,
      result,
    } = buildHarness({
      onEmbedPlaybackConfirmed,
    });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    isPlaybackVideoUiLoadingRef.current = true;

    result.current.notifyImperativeEmbedLoadStarted();

    act(() => {
      jest.advanceTimersByTime(EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS);
    });

    dispatchYoutubeInfoDelivery({ contentWindow, currentTime: 0.25 });

    expect(clearPlaybackVideoUiLoading).toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).toHaveBeenCalled();
  });

  it("retains peak infoDelivery currentTime before embed confirms when buffering reports zero", () => {
    const { lastInfoDeliveryCurrentTimeRef, playbackIframeRef, result } =
      buildHarness({
        embedPlaybackConfirmed: false,
      });
    const contentWindow = { postMessage: jest.fn() } as unknown as Window;
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;

    result.current.notifyImperativeEmbedLoadStarted();

    dispatchYoutubeInfoDelivery({
      contentWindow,
      currentTime: 0.029,
      playerState: YOUTUBE_PLAYER_STATE_PLAYING,
    });

    expect(lastInfoDeliveryCurrentTimeRef.current).toBe(0.029);

    dispatchYoutubeInfoDelivery({
      contentWindow,
      currentTime: 0,
      playerState: 3,
    });

    expect(lastInfoDeliveryCurrentTimeRef.current).toBe(0.029);
  });

  it("syncEmbedToVideoId does not request gesture unlock while transport is paused", () => {
    const { pendingPlayFromGestureRef, result, setEmbedVideoId } = buildHarness(
      {
        isPaused: true,
      },
    );

    result.current.syncEmbedToVideoId("embed-video-id");

    expect(setEmbedVideoId).toHaveBeenCalledWith("embed-video-id");
    expect(pendingPlayFromGestureRef.current).toBe(false);
  });

  it("schedules hidden-tab polling while transport is paused when the playback session is active", () => {
    setDocumentVisibilityState("hidden");
    const setIntervalSpy = jest.spyOn(window, "setInterval");

    buildHarness({
      isPaused: true,
      isPlaying: true,
    });

    expect(setIntervalSpy).toHaveBeenCalledWith(
      expect.any(Function),
      HIDDEN_TAB_YOUTUBE_PLAYER_STATE_POLL_MS,
    );

    setIntervalSpy.mockRestore();
    setDocumentVisibilityState("visible");
  });

  it("does not schedule hidden-tab polling when the document is visible", () => {
    setDocumentVisibilityState("visible");
    const setIntervalSpy = jest.spyOn(window, "setInterval");

    buildHarness({
      isPaused: true,
      isPlaying: true,
    });

    expect(setIntervalSpy).not.toHaveBeenCalledWith(
      expect.any(Function),
      HIDDEN_TAB_YOUTUBE_PLAYER_STATE_POLL_MS,
    );

    setIntervalSpy.mockRestore();
  });

  it("schedules visible-tab audible sync poll when embed is unconfirmed and video UI loading is false", () => {
    setDocumentVisibilityState("visible");
    const setIntervalSpy = jest.spyOn(window, "setInterval");

    try {
      buildHarness({
        isPaused: false,
        isPlaybackVideoUiLoading: false,
        isPlaying: true,
      });

      expect(setIntervalSpy).toHaveBeenCalledWith(
        expect.any(Function),
        PLAYBACK_EMBED_AUDIBLE_SYNC_POLL_MS,
      );
    } finally {
      setIntervalSpy.mockRestore();
    }
  });

  it("schedules visible-tab playback progress sync poll while transport is playing", () => {
    setDocumentVisibilityState("visible");
    const setIntervalSpy = jest.spyOn(window, "setInterval");

    try {
      buildHarness({
        embedPlaybackConfirmed: true,
        isPaused: false,
        isPlaybackVideoUiLoading: false,
        isPlaying: true,
      });

      expect(setIntervalSpy).toHaveBeenCalledWith(
        expect.any(Function),
        PLAYBACK_EMBED_PROGRESS_THROTTLE_MS,
      );
    } finally {
      setIntervalSpy.mockRestore();
    }
  });

  it("does not schedule visible-tab playback progress sync poll when transport is paused", () => {
    setDocumentVisibilityState("visible");
    const setIntervalSpy = jest.spyOn(window, "setInterval");

    try {
      buildHarness({
        isPaused: true,
        isPlaybackVideoUiLoading: false,
        isPlaying: true,
      });

      expect(setIntervalSpy).not.toHaveBeenCalledWith(
        expect.any(Function),
        PLAYBACK_EMBED_PROGRESS_THROTTLE_MS,
      );
    } finally {
      setIntervalSpy.mockRestore();
    }
  });

  it("does not schedule visible-tab audible sync poll when embed playback is already confirmed", () => {
    setDocumentVisibilityState("visible");
    const setIntervalSpy = jest.spyOn(window, "setInterval");

    try {
      buildHarness({
        embedPlaybackConfirmed: true,
        isPaused: false,
        isPlaybackVideoUiLoading: false,
        isPlaying: true,
      });

      expect(setIntervalSpy).not.toHaveBeenCalledWith(
        expect.any(Function),
        PLAYBACK_EMBED_AUDIBLE_SYNC_POLL_MS,
      );
    } finally {
      setIntervalSpy.mockRestore();
    }
  });

  it("visible-tab audible sync poll callback does not request playback sync when transport is paused", () => {
    setDocumentVisibilityState("visible");

    const setIntervalSpy = jest.spyOn(window, "setInterval");

    try {
      const { isPausedRef, isPlayingRef } = buildHarness({
        isPaused: false,
        isPlaybackVideoUiLoading: false,
        isPlaying: true,
      });

      expect(setIntervalSpy).toHaveBeenCalledWith(
        expect.any(Function),
        PLAYBACK_EMBED_AUDIBLE_SYNC_POLL_MS,
      );

      const audiblePollCall = setIntervalSpy.mock.calls.find(
        ([, intervalMs]) => intervalMs === PLAYBACK_EMBED_AUDIBLE_SYNC_POLL_MS,
      );
      if (!audiblePollCall) {
        throw new Error(
          "expected PLAYBACK_EMBED_AUDIBLE_SYNC_POLL_MS interval",
        );
      }

      const pollCallback = audiblePollCall[0] as () => void;

      mockRequestYoutubeEmbedPlaybackSync.mockClear();
      isPausedRef.current = true;
      isPlayingRef.current = true;

      act(() => {
        pollCallback();
      });

      expect(mockRequestYoutubeEmbedPlaybackSync).not.toHaveBeenCalled();
    } finally {
      setIntervalSpy.mockRestore();
    }
  });

  it("re-subscribes hidden-tab polling when isPaused changes during an active session", () => {
    setDocumentVisibilityState("hidden");
    const setIntervalSpy = jest.spyOn(window, "setInterval");
    const clearIntervalSpy = jest.spyOn(window, "clearInterval");
    const queryClient = createTestQueryClient();
    const release = releaseFactory.withDisplayDefaults();
    const releaseId = release.basic_information.id ?? 1;
    const playbackIframeRef = { current: null as HTMLIFrameElement | null };
    const isPlayingRef = { current: true };
    const isPausedRef = { current: false };
    const userYoutubeOverridesRef = { current: new Map<string, string>() };
    const releaseRef = { current: release };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { rerender } = renderHook(
      ({ isPaused }: { isPaused: boolean }) => {
        isPausedRef.current = isPaused;
        return useReleasePlaybackYoutubeEmbed({
          queryClient,
          dispatchSession: jest.fn(),
          refs: {
            playbackIframeRef,
            embedVideoIdRef: { current: null },
            lastSyncedActiveVideoIdRef: { current: null },
            isPlayingRef,
            isPausedRef,
            activeVideoIdRef: { current: null },
            matchedActiveVideoIdRef: { current: null },
            isPlaybackVideoUiLoadingRef: { current: false },
            pendingPlayFromGestureRef: { current: false },
            playbackVideoTransitionTargetIdRef: { current: null },
            playbackVideoUiLoadingTargetVideoIdRef: { current: null },
            playbackVideoUiLoadingEmbedLoadStartedAtMsRef: { current: null },
            playbackVideoUiLoadingCycleStartedAtMsRef: { current: null },
            playbackEmbedLoadStartedAtMsRef: { current: null },
            embedSessionRef: {
              current: initialPlaybackEmbedSessionState,
            },
            similarQueueFetchInFlightRef: { current: false },
            playFromGestureRetryTimeoutsRef: { current: [] as number[] },
            lastInfoDeliveryCurrentTimeRef: { current: undefined },
            lastYoutubeEmbedPlayerStateRef: { current: undefined },
            releaseRef,
            tracksRef: { current: [] as never[] },
            videosRef: { current: [] as never[] },
          },
          isPlaying: true,
          isPaused,
          isPlaybackReady: true,
          isPlaybackEmbedMounted: false,
          isPlaybackVideoUiLoading: false,
          activeVideoId: null,
          matchedActiveVideoId: null,
          pendingTrackPosition: null,
          pendingPreviewVideoUri: null,
          releaseId,
          releaseDetailId: releaseId,
          setEmbedVideoId: jest.fn(),
          setShouldAutoplayEmbed: jest.fn(),
          setIsPlaybackEmbedMounted: jest.fn(),
          clearPlaybackVideoUiLoading: jest.fn(),
          beginPlaybackVideoUiLoading: jest.fn(),
          setPlaybackVideoUiLoadingTargetId: jest.fn(),
          onPlaybackEnded: jest.fn(),
          userYoutubeOverridesRef,
        });
      },
      { wrapper, initialProps: { isPaused: false } },
    );

    const intervalCallsAfterMount = setIntervalSpy.mock.calls.length;
    expect(intervalCallsAfterMount).toBeGreaterThan(0);

    rerender({ isPaused: true });

    expect(clearIntervalSpy).toHaveBeenCalled();
    expect(setIntervalSpy.mock.calls.length).toBeGreaterThan(
      intervalCallsAfterMount,
    );

    setIntervalSpy.mockRestore();
    clearIntervalSpy.mockRestore();
  });

  it("schedules hidden-tab polling when the document becomes hidden during an active session", () => {
    setDocumentVisibilityState("visible");
    const setIntervalSpy = jest.spyOn(window, "setInterval");

    buildHarness({
      isPaused: false,
      isPlaying: true,
    });

    expect(setIntervalSpy).not.toHaveBeenCalledWith(
      expect.any(Function),
      HIDDEN_TAB_YOUTUBE_PLAYER_STATE_POLL_MS,
    );

    act(() => {
      setDocumentVisibilityState("hidden");
    });

    expect(setIntervalSpy).toHaveBeenCalledWith(
      expect.any(Function),
      HIDDEN_TAB_YOUTUBE_PLAYER_STATE_POLL_MS,
    );

    setIntervalSpy.mockRestore();
  });

  it("does not sync activeVideoId to embedVideoId during similar queue fetch when embed playback is confirmed", () => {
    const queryClient = createTestQueryClient();
    const release = releaseFactory.withDisplayDefaults();
    const releaseId = release.basic_information.id ?? 1;
    const setEmbedVideoId = jest.fn();
    const embedVideoIdRef = { current: "video-a" };
    const lastSyncedActiveVideoIdRef = { current: null as string | null };
    const embedSessionRef = {
      current: {
        ...initialPlaybackEmbedSessionState,
        embedConfirmed: true,
      },
    };
    const similarQueueFetchInFlightRef = { current: true };
    const playbackIframeRef = { current: null as HTMLIFrameElement | null };
    const isPlayingRef = { current: true };
    const isPausedRef = { current: false };
    const activeVideoIdRef = { current: "video-a" as string | null };
    const onPlaybackEnded = jest.fn();
    const dispatchSession = jest.fn();
    const userYoutubeOverridesRef = { current: new Map<string, string>() };
    const releaseRef = { current: release };
    const tracksRef = { current: [] as never[] };
    const videosRef = { current: [] as never[] };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { rerender } = renderHook(
      ({ activeVideoId }: { activeVideoId: string | null }) =>
        useReleasePlaybackYoutubeEmbed({
          queryClient,
          dispatchSession,
          refs: {
            playbackIframeRef,
            embedVideoIdRef,
            lastSyncedActiveVideoIdRef,
            isPlayingRef,
            isPausedRef,
            activeVideoIdRef,
            matchedActiveVideoIdRef: { current: null },
            isPlaybackVideoUiLoadingRef: { current: false },
            pendingPlayFromGestureRef: { current: false },
            playbackVideoTransitionTargetIdRef: { current: null },
            playbackVideoUiLoadingTargetVideoIdRef: { current: null },
            playbackVideoUiLoadingEmbedLoadStartedAtMsRef: { current: null },
            playbackVideoUiLoadingCycleStartedAtMsRef: { current: null },
            playbackEmbedLoadStartedAtMsRef: { current: null },
            embedSessionRef,
            similarQueueFetchInFlightRef,
            playFromGestureRetryTimeoutsRef: { current: [] as number[] },
            lastInfoDeliveryCurrentTimeRef: {
              current: undefined as number | undefined,
            },
            lastYoutubeEmbedPlayerStateRef: { current: undefined },
            releaseRef,
            tracksRef,
            videosRef,
          },
          isPlaying: true,
          isPaused: false,
          isPlaybackReady: true,
          isPlaybackEmbedMounted: false,
          isPlaybackVideoUiLoading: false,
          activeVideoId,
          matchedActiveVideoId: activeVideoId,
          pendingTrackPosition: null,
          pendingPreviewVideoUri: null,
          releaseId,
          releaseDetailId: releaseId,
          setEmbedVideoId,
          setShouldAutoplayEmbed: jest.fn(),
          setIsPlaybackEmbedMounted: jest.fn(),
          clearPlaybackVideoUiLoading: jest.fn(),
          beginPlaybackVideoUiLoading: jest.fn(),
          setPlaybackVideoUiLoadingTargetId: jest.fn(),
          onPlaybackEnded,
          userYoutubeOverridesRef,
        }),
      {
        wrapper,
        initialProps: { activeVideoId: "video-a" as string | null },
      },
    );

    setEmbedVideoId.mockClear();
    rerender({ activeVideoId: "video-b" });
    expect(setEmbedVideoId).not.toHaveBeenCalled();

    similarQueueFetchInFlightRef.current = false;
    embedSessionRef.current = {
      ...embedSessionRef.current,
      embedConfirmed: false,
    };
    rerender({ activeVideoId: "video-b" });
    expect(setEmbedVideoId).toHaveBeenCalledWith("video-b");
  });

  it("when embed playback is already confirmed, later PLAYING infoDelivery does not re-sync the embed", () => {
    const onEmbedInfoDelivery = jest.fn();
    const onEmbedPlaybackConfirmed = jest.fn();
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const { playbackIframeRef, playbackVideoUiLoadingCycleStartedAtMsRef } =
      buildHarness({
        embedPlaybackConfirmed: true,
        isPlaybackVideoUiLoading: false,
        onEmbedInfoDelivery,
        onEmbedPlaybackConfirmed,
      });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    playbackVideoUiLoadingCycleStartedAtMsRef.current =
      Date.now() - EMBED_PLAYBACK_CONFIRM_PLAYING_MIN_MS;

    mockRequestYoutubeEmbedPlaybackSync.mockClear();
    mockRefreshYoutubeEmbedPlayerLayout.mockClear();

    dispatchYoutubeInfoDelivery({
      contentWindow,
      currentTime: 4,
      playerState: YOUTUBE_PLAYER_STATE_PLAYING,
    });
    dispatchYoutubeInfoDelivery({
      contentWindow,
      currentTime: 5,
      playerState: YOUTUBE_PLAYER_STATE_PLAYING,
    });

    expect(onEmbedInfoDelivery).toHaveBeenCalledTimes(2);
    expect(mockRequestYoutubeEmbedPlaybackSync).not.toHaveBeenCalled();
    expect(mockRefreshYoutubeEmbedPlayerLayout).not.toHaveBeenCalled();
    expect(onEmbedPlaybackConfirmed).not.toHaveBeenCalled();
  });

  it("when embed playback is already confirmed, a same-video sync does not swallow a later pause", () => {
    const postMessage = jest.fn();
    const contentWindow = { postMessage } as unknown as Window;
    const { dispatchSession, embedVideoIdRef, playbackIframeRef, result } =
      buildHarness({
        embedPlaybackConfirmed: true,
        isPaused: false,
        isPlaybackEmbedMounted: true,
        isPlaying: true,
      });
    playbackIframeRef.current = { contentWindow } as HTMLIFrameElement;
    embedVideoIdRef.current = "same-video-id";

    result.current.syncEmbedToVideoId("same-video-id");

    dispatchYoutubeInfoDelivery({
      contentWindow,
      currentTime: 4,
      playerState: YOUTUBE_PLAYER_STATE_PLAYING,
    });

    mockPostYoutubePlayerCommand.mockClear();
    dispatchSession.mockClear();

    dispatchYoutubePlayerState({
      contentWindow,
      playerState: YOUTUBE_PLAYER_STATE_PAUSED,
    });

    expect(
      mockPostYoutubePlayerCommand.mock.calls.filter(
        ([commandInput]) => commandInput.command === "playVideo",
      ),
    ).toEqual([]);
    expect(dispatchSession).toHaveBeenCalledWith({ type: "PAUSE" });
  });
});
