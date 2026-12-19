import { beforeEach, describe, expect, it } from "@jest/globals";
import { api } from "src/api/urls";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { testUnauthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { createTestQueryClient } from "src/tests/utils/testQueryClient";
import type { DiscogsRelease } from "src/types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import { createQueueItem } from "src/utils/playbackQueue";
import { renderFeatureHook } from "test-utils";

const mockStartPlayback = jest.fn();
const mockAddToQueue = jest.fn();
const mockClearQueue = jest.fn();
const mockReplaceUpcomingQueue = jest.fn();

const playbackSession = {
  isMiniPlayerVisible: false,
  isPlaying: false,
  autoPlayOnQueueAdd: true,
  release: null as DiscogsRelease | null,
  activeTrackPosition: null as string | null,
  isReleasePreview: false,
  queue: [] as PlaybackQueueItem[],
};

jest.mock("src/context/releasePlayback.context", () => ({
  useReleasePlayback: () => ({
    startPlayback: mockStartPlayback,
    addToQueue: mockAddToQueue,
    clearQueue: mockClearQueue,
    replaceUpcomingQueue: mockReplaceUpcomingQueue,
    ...playbackSession,
  }),
}));

jest.mock("src/hooks/useFilterAtoms.hook", () => ({
  useAllReleases: () => [
    releaseFactory.withDisplayDefaults({ instance_id: "9001" }),
  ],
}));

const collectionLoadState = { isLoading: false };

jest.mock("src/hooks/useCollectionData.hook", () => ({
  useCollectionLoadState: () => collectionLoadState,
}));

jest.mock("src/utils/playbackQueueToast", () => ({
  showPlaybackQueueSuccessToast: jest.fn(),
}));

const mockShowPlaylistSkippedNotInCollectionToast = jest.fn();

const mockShowPlaylistCollectionStillLoadingToast = jest.fn();

jest.mock("src/utils/playlistToast", () => ({
  showPlaylistSkippedNotInCollectionToast: (...args: unknown[]) =>
    mockShowPlaylistSkippedNotInCollectionToast(...args),
  showPlaylistCollectionStillLoadingToast: () =>
    mockShowPlaylistCollectionStillLoadingToast(),
  showPlaylistTrackAddedToast: jest.fn(),
  showPlaylistTrackRemovedToast: jest.fn(),
  showPlaylistTracksAddedToast: jest.fn(),
}));

const mockToastError = jest.fn();

jest.mock("src/utils/toast", () => ({
  toast: {
    error: (...args: unknown[]) => mockToastError(...args),
    success: jest.fn(),
    loading: jest.fn(),
    dismiss: jest.fn(),
  },
}));

jest.mock("src/api/urls", () => ({
  api: {
    recordPublicPlaylistPlay: jest.fn(),
    recordPublicPlaylistView: jest.fn(),
  },
}));

const mockApi = jest.mocked(api);
const publicPlaylistEngagementApiError = new Error(
  "Public playlist engagement API request failed",
);

const queryClient = createTestQueryClient();

const renderPlaylistPlaybackHook = () =>
  renderFeatureHook(() => usePlaylistPlayback(), {
    queryClient,
    authInitialState: testUnauthenticatedAuthState,
    includeCollectionSync: false,
  });

let usePlaylistPlayback: typeof import("src/hooks/usePlaylistPlayback.hook")["usePlaylistPlayback"];

beforeEach(async () => {
  jest.clearAllMocks();
  mockApiResponse(
    true,
    mockApi.recordPublicPlaylistPlay,
    {
      ok: true,
      shareStats: { publicViewCount: 0, publicPlayCount: 1 },
    },
    publicPlaylistEngagementApiError,
  );
  mockApiResponse(
    true,
    mockApi.recordPublicPlaylistView,
    {
      ok: true,
      shareStats: { publicViewCount: 1, publicPlayCount: 0 },
    },
    publicPlaylistEngagementApiError,
  );
  playbackSession.isMiniPlayerVisible = false;
  playbackSession.isPlaying = false;
  playbackSession.autoPlayOnQueueAdd = true;
  playbackSession.release = null;
  playbackSession.activeTrackPosition = null;
  playbackSession.isReleasePreview = false;
  playbackSession.queue = [];
  collectionLoadState.isLoading = false;
  ({ usePlaylistPlayback } = await import(
    "src/hooks/usePlaylistPlayback.hook"
  ));
});

describe("usePlaylistPlayback", () => {
  it("starts playback on the first playable row and queues the rest", () => {
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
        track_title: "Second",
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTracks(tracks);

    expect(mockClearQueue).toHaveBeenCalled();
    expect(mockStartPlayback).toHaveBeenCalledWith(
      expect.objectContaining({
        trackPosition: "A1",
        rebuildAlbumQueue: false,
        startPaused: false,
        upcomingQueue: [expect.objectContaining({ trackPosition: "A2" })],
      }),
    );
    expect(mockReplaceUpcomingQueue).not.toHaveBeenCalled();
    expect(mockAddToQueue).not.toHaveBeenCalled();
  });

  it("playPlaylistTrack starts at the clicked row and queues later playlist rows", () => {
    const secondTrack = playlistTrackRowFactory.opening({
      track_key: "9001:A2",
      track_position: "A2",
      sort_order: 2,
      track_title: "Second",
    });
    const tracks = [
      playlistTrackRowFactory.opening(),
      secondTrack,
      playlistTrackRowFactory.opening({
        track_key: "9001:A3",
        track_position: "A3",
        sort_order: 3,
        track_title: "Third",
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTrack(secondTrack, tracks);

    expect(mockClearQueue).toHaveBeenCalled();
    expect(mockStartPlayback).toHaveBeenCalledWith(
      expect.objectContaining({
        trackPosition: "A2",
        rebuildAlbumQueue: false,
        upcomingQueue: [expect.objectContaining({ trackPosition: "A3" })],
      }),
    );
    expect(mockReplaceUpcomingQueue).not.toHaveBeenCalled();
  });

  it("syncPlaylistQueueToTrackOrder replaces the upcoming queue when it no longer matches playlist order", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
        track_title: "Second",
      }),
      playlistTrackRowFactory.opening({
        track_key: "9001:A3",
        track_position: "A3",
        sort_order: 3,
        track_title: "Third",
      }),
    ];

    playbackSession.isMiniPlayerVisible = true;
    playbackSession.isPlaying = true;
    playbackSession.release = release;
    playbackSession.activeTrackPosition = "A1";
    playbackSession.queue = [
      createQueueItem({
        release,
        trackPosition: "A3",
        trackTitle: "Third",
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.syncPlaylistQueueToTrackOrder(tracks);

    expect(mockReplaceUpcomingQueue).toHaveBeenCalledWith([
      expect.objectContaining({ trackPosition: "A2" }),
      expect.objectContaining({ trackPosition: "A3" }),
    ]);
  });

  it("addPlaylistToQueue appends playable rows without clearing or replacing the queue when transport is active", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
        track_title: "Second",
      }),
    ];

    playbackSession.isMiniPlayerVisible = true;
    playbackSession.isPlaying = true;
    playbackSession.release = release;
    playbackSession.activeTrackPosition = "B1";

    const { result } = renderPlaylistPlaybackHook();

    result.current.addPlaylistToQueue(tracks);

    expect(mockClearQueue).not.toHaveBeenCalled();
    expect(mockStartPlayback).not.toHaveBeenCalled();
    expect(mockReplaceUpcomingQueue).not.toHaveBeenCalled();
    expect(mockAddToQueue).toHaveBeenCalledTimes(2);
    expect(mockAddToQueue).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ trackPosition: "A1", trackTitle: "Opening" }),
    );
    expect(mockAddToQueue).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ trackPosition: "A2", trackTitle: "Second" }),
    );
  });

  it("when some playlist rows are not in the collection, shows the skipped-track toast copy", () => {
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "8888:A1",
        track_position: "A1",
        instance_id: "8888",
        sort_order: 2,
        track_title: "Off collection",
        youtube_id: null,
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.addPlaylistToQueue(tracks);

    expect(mockShowPlaylistSkippedNotInCollectionToast).toHaveBeenCalledWith(1);
  });

  it("addPlaylistToQueue starts the first row when nothing is playing yet", () => {
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
        track_title: "Second",
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.addPlaylistToQueue(tracks);

    expect(mockClearQueue).not.toHaveBeenCalled();
    expect(mockStartPlayback).toHaveBeenCalledWith(
      expect.objectContaining({
        trackPosition: "A1",
        rebuildAlbumQueue: false,
      }),
    );
    expect(mockStartPlayback.mock.calls[0]?.[0]).not.toHaveProperty(
      "startPaused",
    );
    expect(mockAddToQueue).toHaveBeenCalledTimes(1);
    expect(mockAddToQueue).toHaveBeenCalledWith(
      expect.objectContaining({ trackPosition: "A2" }),
    );
    expect(mockReplaceUpcomingQueue).not.toHaveBeenCalled();
  });

  it("when collection is still loading and a row is unresolved, holds playback without the skipped-track toast", () => {
    collectionLoadState.isLoading = true;
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "8888:A1",
        track_position: "A1",
        instance_id: "8888",
        sort_order: 2,
        track_title: "Off collection",
        youtube_id: null,
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTracks(tracks);

    expect(mockStartPlayback).not.toHaveBeenCalled();
    expect(mockShowPlaylistSkippedNotInCollectionToast).not.toHaveBeenCalled();
    expect(mockShowPlaylistCollectionStillLoadingToast).toHaveBeenCalledTimes(
      1,
    );
  });

  it("when collection is still loading and every row can already play, starts playback", () => {
    collectionLoadState.isLoading = true;
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
        track_title: "Second",
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTracks(tracks);

    expect(mockStartPlayback).toHaveBeenCalled();
    expect(mockToastError).not.toHaveBeenCalled();
  });
});
