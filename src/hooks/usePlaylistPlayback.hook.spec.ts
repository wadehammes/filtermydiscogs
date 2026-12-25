import { beforeEach, describe, expect, it } from "@jest/globals";
import { waitFor } from "@testing-library/react";
import { api } from "src/api/urls";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { PLAYLIST_TRACK_NOT_PLAYABLE_TOAST } from "src/constants/playlistPlaybackCopy.constants";
import { discogsReleaseQueryOptions } from "src/hooks/queries/useDiscogsReleaseQuery";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import {
  buildE2eAlbumOneDualTrackDistinctVideosReleaseDetail,
  buildE2eReleaseDetailWithYoutubeVideoId,
} from "src/tests/msw/e2eReleaseDetailData";
import {
  E2E_ALBUM_ONE,
  E2E_DISCOGS_RELEASE_ID_ONE,
} from "src/tests/msw/e2eSession.constants";
import {
  testAuthenticatedAuthState,
  testUnauthenticatedAuthState,
} from "src/tests/utils/testAuthStates";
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

const mockUseAllReleases = jest.fn(() => [
  releaseFactory.withDisplayDefaults({ instance_id: "9001" }),
]);

jest.mock("src/hooks/useFilterAtoms.hook", () => ({
  useAllReleases: () => mockUseAllReleases(),
}));

const mockShowPlaybackQueueSuccessToast = jest.fn();

jest.mock("src/utils/playbackQueueToast", () => ({
  showPlaybackQueueSuccessToast: (...args: unknown[]) =>
    mockShowPlaybackQueueSuccessToast(...args),
}));

const mockShowPlaylistSkippedNotInCollectionToast = jest.fn();

jest.mock("src/utils/playlistToast", () => ({
  showPlaylistSkippedNotInCollectionToast: (...args: unknown[]) =>
    mockShowPlaylistSkippedNotInCollectionToast(...args),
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
    discogsRelease: jest.fn(),
    saveTrackYoutubeOverride: jest.fn(),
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
  queryClient.clear();
  mockApiResponse(
    true,
    mockApi.saveTrackYoutubeOverride,
    { ok: true },
    new Error("saveTrackYoutubeOverride failed"),
  );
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
  mockUseAllReleases.mockImplementation(() => [
    releaseFactory.withDisplayDefaults({ instance_id: "9001" }),
  ]);
  mockApi.discogsRelease.mockReset();
  ({ usePlaylistPlayback } = await import(
    "src/hooks/usePlaylistPlayback.hook"
  ));
});

describe("usePlaylistPlayback", () => {
  it("passes youtubeVideoId on startPlayback when the row has a user-set link in the collection", async () => {
    const tracks = [
      playlistTrackRowFactory.opening({ youtube_id: "dQw4w9WgXcQ" }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTracks(tracks);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalled();
    });

    expect(mockStartPlayback).toHaveBeenCalledWith(
      expect.objectContaining({
        trackPosition: "A1",
        rebuildAlbumQueue: false,
        startPaused: false,
        youtubeVideoId: "dQw4w9WgXcQ",
      }),
    );
  });

  it("starts playback on the first playable row and queues the rest", async () => {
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

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalled();
    });

    expect(mockClearQueue).toHaveBeenCalled();
    expect(mockStartPlayback).toHaveBeenCalledWith(
      expect.objectContaining({
        trackPosition: "A1",
        rebuildAlbumQueue: false,
        startPaused: false,
        upcomingQueue: [expect.objectContaining({ trackPosition: "A2" })],
      }),
    );
    await waitFor(() => {
      expect(mockReplaceUpcomingQueue).toHaveBeenCalled();
    });
    expect(mockAddToQueue).not.toHaveBeenCalled();
  });

  it("playPlaylistTrack starts at the clicked row and queues later playlist rows", async () => {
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

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalled();
    });

    expect(mockClearQueue).toHaveBeenCalled();
    expect(mockStartPlayback).toHaveBeenCalledWith(
      expect.objectContaining({
        trackPosition: "A2",
        rebuildAlbumQueue: false,
        upcomingQueue: [expect.objectContaining({ trackPosition: "A3" })],
      }),
    );
    await waitFor(() => {
      expect(mockReplaceUpcomingQueue).toHaveBeenCalled();
    });
  });

  it("when a playlist row is not in the collection and has no saved youtube_id, shows the not-playable toast", async () => {
    const unplayableTrack = playlistTrackRowFactory.opening({
      track_key: "8888:A1",
      track_position: "A1",
      instance_id: "8888",
      youtube_id: null,
    });

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTrack(unplayableTrack, [unplayableTrack]);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        PLAYLIST_TRACK_NOT_PLAYABLE_TOAST,
      );
    });
    expect(mockClearQueue).not.toHaveBeenCalled();
    expect(mockStartPlayback).not.toHaveBeenCalled();
  });

  it("when playPlaylistTrack starts on an unplayable row and a later row is playable, starts playback at the later row", async () => {
    const unplayableTrack = playlistTrackRowFactory.opening({
      track_key: "8888:A1",
      track_position: "A1",
      instance_id: "8888",
      youtube_id: null,
      discogs_release_id: null,
    });
    const playableTrack = playlistTrackRowFactory.opening({
      track_key: "9001:A2",
      track_position: "A2",
      sort_order: 2,
      track_title: "Second",
    });
    const tracks = [unplayableTrack, playableTrack];

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTrack(unplayableTrack, tracks);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalled();
    });
    expect(mockStartPlayback).toHaveBeenCalledWith(
      expect.objectContaining({
        trackPosition: "A2",
        trackTitle: "Second",
      }),
    );
    expect(mockToastError).not.toHaveBeenCalled();
  });

  it("syncPlaylistQueueToTrackOrder replaces the upcoming queue when it no longer matches playlist order", async () => {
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

    await waitFor(() => {
      expect(mockReplaceUpcomingQueue).toHaveBeenCalled();
    });

    expect(mockReplaceUpcomingQueue).toHaveBeenCalledWith([
      expect.objectContaining({ trackPosition: "A2" }),
      expect.objectContaining({ trackPosition: "A3" }),
    ]);
  });

  it("addPlaylistToQueue appends playable rows without clearing or replacing the queue when transport is active", async () => {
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

    await waitFor(() => {
      expect(mockAddToQueue).toHaveBeenCalledTimes(2);
    });

    expect(mockClearQueue).not.toHaveBeenCalled();
    expect(mockStartPlayback).not.toHaveBeenCalled();
    expect(mockReplaceUpcomingQueue).not.toHaveBeenCalled();
    expect(mockAddToQueue).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ trackPosition: "A1", trackTitle: "Opening" }),
    );
    expect(mockAddToQueue).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ trackPosition: "A2", trackTitle: "Second" }),
    );
  });

  it("when some playlist rows are not in the collection, shows the skipped-track toast copy", async () => {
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

    await waitFor(() => {
      expect(mockShowPlaylistSkippedNotInCollectionToast).toHaveBeenCalledWith(
        1,
      );
    });
  });

  it("addPlaylistToQueue does not skip UserTrack rows with discogs_release_id before the collection finishes loading", async () => {
    mockUseAllReleases.mockReturnValueOnce([]);

    const detail = buildE2eReleaseDetailWithYoutubeVideoId(
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_ALBUM_ONE,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );

    queryClient.setQueryData(
      discogsReleaseQueryOptions(String(E2E_DISCOGS_RELEASE_ID_ONE)).queryKey,
      detail,
    );

    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "7777",
        track_key: "7777:A1",
        track_position: "A",
        youtube_id: null,
        youtube_id_user_set: false,
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.addPlaylistToQueue(tracks);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalled();
    });

    expect(mockShowPlaylistSkippedNotInCollectionToast).not.toHaveBeenCalled();
  });

  it("addPlaylistToQueue starts the first row when nothing is playing yet", async () => {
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

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalled();
    });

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

    await waitFor(() => {
      expect(mockAddToQueue).toHaveBeenCalledTimes(1);
    });

    expect(mockAddToQueue).toHaveBeenCalledWith(
      expect.objectContaining({ trackPosition: "A2" }),
    );
    expect(mockReplaceUpcomingQueue).not.toHaveBeenCalled();
  });

  it("playPlaylistTracks shows an error when no rows are playable", async () => {
    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "8888",
        track_key: "8888:A1",
        youtube_id: null,
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTracks(tracks);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "No playlist tracks are in your collection or ready to play.",
      );
    });
  });

  it("records public playlist play when publicEngagementPlaylistId is set", async () => {
    const tracks = [playlistTrackRowFactory.opening()];

    const { result } = renderFeatureHook(
      () =>
        usePlaylistPlayback({
          publicEngagementPlaylistId: "public-playlist-1",
        }),
      {
        queryClient,
        authInitialState: testUnauthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    result.current.playPlaylistTracks(tracks);

    await waitFor(() => {
      expect(mockApi.recordPublicPlaylistPlay.mock.calls[0]?.[0]).toBe(
        "public-playlist-1",
      );
      expect(mockStartPlayback).toHaveBeenCalled();
    });
  });

  it("addPlaylistToQueue syncs youtube_id from Discogs after warming release detail", async () => {
    const detail = buildE2eReleaseDetailWithYoutubeVideoId(
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_ALBUM_ONE,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );

    queryClient.setQueryData(
      discogsReleaseQueryOptions(String(E2E_DISCOGS_RELEASE_ID_ONE)).queryKey,
      detail,
    );

    const tracks = [
      playlistTrackRowFactory.opening({
        track_key: "9001:A",
        track_position: "A",
        youtube_id: null,
        youtube_id_user_set: false,
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
      }),
    ];

    const { result } = renderFeatureHook(() => usePlaylistPlayback(), {
      queryClient,
      authInitialState: testAuthenticatedAuthState,
      includeCollectionSync: false,
    });

    result.current.addPlaylistToQueue(tracks);

    await waitFor(() => {
      expect(mockApi.saveTrackYoutubeOverride).toHaveBeenCalled();
    });

    expect(mockApi.saveTrackYoutubeOverride).toHaveBeenCalledWith(
      expect.objectContaining({
        track_key: "9001:A",
        youtube_id: E2E_EMBED_MOCK_VIDEO_IDS.normal,
        youtube_id_user_set: false,
      }),
    );
  });

  it("addPlaylistToQueue assigns each same-album row its own Discogs embed", async () => {
    const detail = buildE2eAlbumOneDualTrackDistinctVideosReleaseDetail();

    queryClient.setQueryData(
      discogsReleaseQueryOptions(String(E2E_DISCOGS_RELEASE_ID_ONE)).queryKey,
      detail,
    );

    const tracks = [
      playlistTrackRowFactory.opening({
        track_key: "9001:A",
        track_position: "A",
        youtube_id: null,
        youtube_id_user_set: false,
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
      }),
      playlistTrackRowFactory.opening({
        track_key: "9001:B",
        track_position: "B",
        track_title: "Second",
        sort_order: 2,
        youtube_id: null,
        youtube_id_user_set: false,
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
      }),
    ];

    playbackSession.isMiniPlayerVisible = true;
    playbackSession.isPlaying = true;

    const { result } = renderFeatureHook(() => usePlaylistPlayback(), {
      queryClient,
      authInitialState: testAuthenticatedAuthState,
      includeCollectionSync: false,
    });

    result.current.addPlaylistToQueue(tracks);

    await waitFor(() => {
      expect(mockAddToQueue).toHaveBeenCalledTimes(2);
    });

    expect(mockAddToQueue).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        trackPosition: "A",
        youtubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normal,
      }),
    );
    expect(mockAddToQueue).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        trackPosition: "B",
        youtubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
      }),
    );
  });

  it("playPlaylistTrack shows an error when the row is not in the provided playlist order", async () => {
    const track = playlistTrackRowFactory.opening();
    const otherTrack = playlistTrackRowFactory.opening({
      track_key: "9001:A2",
      track_position: "A2",
      sort_order: 2,
    });

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTrack(track, [otherTrack]);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "This track is not in the playlist.",
      );
    });
    expect(mockStartPlayback).not.toHaveBeenCalled();
  });

  it("warmPlaylistTrackPlayback prefetches release detail when the row has a Discogs release id", () => {
    const prefetchQuery = jest.spyOn(queryClient, "prefetchQuery");
    const track = playlistTrackRowFactory.opening({
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    });

    const { result } = renderPlaylistPlaybackHook();

    result.current.warmPlaylistTrackPlayback(track);

    expect(prefetchQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: discogsReleaseQueryOptions(String(E2E_DISCOGS_RELEASE_ID_ONE))
          .queryKey,
      }),
    );
    prefetchQuery.mockRestore();
  });

  it("addPlaylistToQueue abandons the start when a newer playlist play supersedes enrichment", async () => {
    const detail = buildE2eReleaseDetailWithYoutubeVideoId(
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_ALBUM_ONE,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    let resolveDetail: ((value: typeof detail) => void) | undefined;

    mockApi.discogsRelease.mockImplementation(() => {
      return new Promise((resolve) => {
        resolveDetail = resolve;
      });
    });

    const slowTrack = playlistTrackRowFactory.opening({
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    });
    const fastTrack = playlistTrackRowFactory.opening({
      track_key: "9001:A2",
      track_position: "A2",
      sort_order: 2,
      youtube_id: "abc12345678",
      youtube_id_user_set: true,
    });
    const tracks = [slowTrack, fastTrack];

    const { result } = renderFeatureHook(() => usePlaylistPlayback(), {
      queryClient,
      authInitialState: testAuthenticatedAuthState,
      includeCollectionSync: false,
    });

    result.current.addPlaylistToQueue([slowTrack]);
    result.current.playPlaylistTrack(fastTrack, tracks);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalledTimes(1);
    });

    resolveDetail?.(detail);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalledTimes(1);
    });
  });

  it("playPlaylistTrack starts without waiting on Discogs when the row already has a user-set youtube id", async () => {
    mockApi.discogsRelease.mockImplementation(
      () => new Promise<never>(() => undefined),
    );

    const track = playlistTrackRowFactory.opening({
      youtube_id: "abc12345678",
      youtube_id_user_set: true,
    });

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTrack(track, [track]);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalledWith(
        expect.objectContaining({
          youtubeVideoId: "abc12345678",
        }),
      );
    });
    expect(mockClearQueue).toHaveBeenCalled();
  });

  it("when a later playlist row play finishes first, keeps that row playing after the earlier Discogs fetch resolves", async () => {
    const firstDetail = buildE2eReleaseDetailWithYoutubeVideoId(
      111,
      "First Album",
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    const secondDetail = buildE2eReleaseDetailWithYoutubeVideoId(
      222,
      "Second Album",
      E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    );
    let resolveFirstDetail: ((detail: typeof firstDetail) => void) | undefined;

    mockApi.discogsRelease.mockImplementation((releaseId: string) => {
      if (releaseId === "111") {
        return new Promise((resolve) => {
          resolveFirstDetail = resolve;
        });
      }

      return Promise.resolve(secondDetail);
    });

    const firstTrack = playlistTrackRowFactory.opening({
      discogs_release_id: 111,
      youtube_id: null,
      youtube_id_user_set: false,
    });
    const secondTrack = playlistTrackRowFactory.opening({
      track_key: "9002:A1",
      track_position: "A1",
      instance_id: "9002",
      sort_order: 2,
      track_title: "Second album",
      discogs_release_id: 222,
      youtube_id: "dQw4w9WgXcQ",
      youtube_id_user_set: true,
    });
    const tracks = [firstTrack, secondTrack];

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTrack(firstTrack, tracks);
    result.current.playPlaylistTrack(secondTrack, tracks);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalledWith(
        expect.objectContaining({
          trackTitle: "Second album",
        }),
      );
    });

    expect(mockStartPlayback).toHaveBeenCalledTimes(1);

    const saveCallsBeforeStaleResolve =
      mockApi.saveTrackYoutubeOverride.mock.calls.length;

    resolveFirstDetail?.(firstDetail);

    await waitFor(() => {
      expect(mockStartPlayback.mock.calls.at(-1)?.[0]).toEqual(
        expect.objectContaining({
          trackTitle: "Second album",
        }),
      );
    });
    expect(mockStartPlayback).toHaveBeenCalledTimes(1);
    expect(mockReplaceUpcomingQueue).not.toHaveBeenCalledWith([
      expect.objectContaining({ trackTitle: "Second album" }),
    ]);
    expect(mockApi.saveTrackYoutubeOverride.mock.calls.length).toBe(
      saveCallsBeforeStaleResolve,
    );
  });

  it("syncPlaylistQueueToTrackOrder does not cancel a later playPlaylistTrack while an earlier Discogs fetch is pending", async () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const firstDetail = buildE2eReleaseDetailWithYoutubeVideoId(
      111,
      "First Album",
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    const secondDetail = buildE2eReleaseDetailWithYoutubeVideoId(
      222,
      "Second Album",
      E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    );
    let resolveFirstDetail: ((detail: typeof firstDetail) => void) | undefined;

    mockApi.discogsRelease.mockImplementation((releaseId: string) => {
      if (releaseId === "111") {
        return new Promise((resolve) => {
          resolveFirstDetail = resolve;
        });
      }

      return Promise.resolve(secondDetail);
    });

    const tracks = [
      playlistTrackRowFactory.opening({
        discogs_release_id: 111,
        youtube_id: null,
        youtube_id_user_set: false,
      }),
      playlistTrackRowFactory.opening({
        track_key: "9002:A1",
        track_position: "A1",
        instance_id: "9002",
        sort_order: 2,
        track_title: "Second album",
        discogs_release_id: 222,
        youtube_id: "dQw4w9WgXcQ",
        youtube_id_user_set: true,
      }),
    ];

    playbackSession.isMiniPlayerVisible = true;
    playbackSession.isPlaying = true;
    playbackSession.release = release;
    playbackSession.activeTrackPosition = "A1";
    playbackSession.queue = [
      createQueueItem({
        release,
        trackPosition: "A2",
        trackTitle: "Queued",
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTrack(tracks[0] as (typeof tracks)[0], tracks);
    result.current.syncPlaylistQueueToTrackOrder(tracks);
    result.current.playPlaylistTrack(tracks[1] as (typeof tracks)[1], tracks);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalledWith(
        expect.objectContaining({
          trackTitle: "Second album",
        }),
      );
    });

    resolveFirstDetail?.(firstDetail);

    await waitFor(() => {
      expect(mockStartPlayback.mock.calls.at(-1)?.[0]).toEqual(
        expect.objectContaining({
          trackTitle: "Second album",
        }),
      );
    });
    expect(mockStartPlayback).toHaveBeenCalledTimes(1);
  });

  it("playPlaylistTracks starts at the first playable row when earlier playlist rows are off the collection", async () => {
    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "8888",
        track_key: "8888:A1",
        track_position: "A1",
        sort_order: 1,
        youtube_id: null,
      }),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
        track_title: "Second",
        youtube_id: "abc12345678",
        youtube_id_user_set: true,
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTracks(tracks);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalledWith(
        expect.objectContaining({
          trackPosition: "A2",
          trackTitle: "Second",
        }),
      );
    });
    expect(mockShowPlaybackQueueSuccessToast).toHaveBeenCalled();
  });

  it("playPlaylistTracks shows public-sharing copy when options.releases is set and nothing is playable", async () => {
    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "8888",
        track_key: "8888:A1",
        youtube_id: null,
      }),
    ];

    const { result } = renderFeatureHook(
      () =>
        usePlaylistPlayback({
          releases: [],
        }),
      {
        queryClient,
        authInitialState: testUnauthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    result.current.playPlaylistTracks(tracks);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "No tracks on this playlist are available to play.",
      );
    });
  });

  it("playPlaylistTracks shows the skipped-not-in-collection toast when later rows are playable", async () => {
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

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalled();
    });

    expect(mockShowPlaylistSkippedNotInCollectionToast).toHaveBeenCalledWith(1);
  });

  it("addPlaylistToQueue shows an error when no rows are playable", async () => {
    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "8888",
        track_key: "8888:A1",
        youtube_id: null,
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.addPlaylistToQueue(tracks);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "No playlist tracks are in your collection or ready to play.",
      );
    });
    expect(mockStartPlayback).not.toHaveBeenCalled();
  });

  it("addPlaylistToQueue starts paused when autoPlayOnQueueAdd is disabled", async () => {
    playbackSession.autoPlayOnQueueAdd = false;
    const tracks = [playlistTrackRowFactory.opening()];

    const { result } = renderPlaylistPlaybackHook();

    result.current.addPlaylistToQueue(tracks);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalledWith(
        expect.objectContaining({ startPaused: true }),
      );
    });
  });

  it("addPlaylistToQueue surfaces the not-playable toast when enrichment fails", async () => {
    mockUseAllReleases.mockReturnValueOnce([]);
    mockApi.discogsRelease.mockRejectedValue(new Error("Discogs failed"));

    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "7777",
        track_key: "7777:A1",
        youtube_id: null,
        youtube_id_user_set: false,
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.addPlaylistToQueue(tracks);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        PLAYLIST_TRACK_NOT_PLAYABLE_TOAST,
      );
    });
  });

  it("playPlaylistTrack does not start until Discogs embed resolution completes on the slow path", async () => {
    const detail = buildE2eReleaseDetailWithYoutubeVideoId(
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_ALBUM_ONE,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    let resolveDetail: ((value: typeof detail) => void) | undefined;

    mockApi.discogsRelease.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDetail = resolve;
        }),
    );

    const track = playlistTrackRowFactory.opening({
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    });

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTrack(track, [track]);

    expect(mockStartPlayback).not.toHaveBeenCalled();
    expect(mockClearQueue).not.toHaveBeenCalled();

    resolveDetail?.(detail);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalledTimes(1);
    });
    expect(mockStartPlayback).toHaveBeenCalledWith(
      expect.objectContaining({
        trackPosition: "A1",
        trackTitle: "Opening",
      }),
    );
    expect(mockClearQueue).toHaveBeenCalledTimes(1);
  });

  it("playPlaylistTrack shows public-sharing copy when start is unplayable and options.releases is set", async () => {
    const unplayableTrack = playlistTrackRowFactory.opening({
      instance_id: "8888",
      track_key: "8888:A1",
      youtube_id: null,
    });

    const { result } = renderFeatureHook(
      () =>
        usePlaylistPlayback({
          releases: [],
        }),
      {
        queryClient,
        authInitialState: testUnauthenticatedAuthState,
        includeCollectionSync: false,
      },
    );

    result.current.playPlaylistTrack(unplayableTrack, [unplayableTrack]);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "This track is not available to play from this playlist.",
      );
    });
  });

  it("playPlaylistTrack shows the not-playable toast when the Discogs embed fetch rejects", async () => {
    mockUseAllReleases.mockReturnValueOnce([]);
    mockApi.discogsRelease.mockRejectedValue(new Error("Discogs failed"));

    const track = playlistTrackRowFactory.opening({
      instance_id: "7777",
      track_key: "7777:A1",
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    });

    const { result } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTrack(track, [track]);

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        PLAYLIST_TRACK_NOT_PLAYABLE_TOAST,
      );
    });
  });

  it("syncPlaylistQueueToTrackOrder skips replacing the upcoming queue when it already matches playlist order", async () => {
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
    playbackSession.activeTrackPosition = "A1";
    playbackSession.queue = [
      createQueueItem({
        release,
        trackPosition: "A2",
        trackTitle: "Second",
      }),
    ];

    const { result } = renderPlaylistPlaybackHook();

    result.current.syncPlaylistQueueToTrackOrder(tracks);

    await waitFor(() => {
      expect(mockReplaceUpcomingQueue).not.toHaveBeenCalled();
    });
  });

  it("syncPlaylistQueueToTrackOrder ignores stale enrichment after a newer sync starts", async () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const detail = buildE2eReleaseDetailWithYoutubeVideoId(
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_ALBUM_ONE,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    let resolveEmbed: ((value: typeof detail) => void) | undefined;

    mockApi.discogsRelease.mockImplementation(() => {
      return new Promise((resolve) => {
        resolveEmbed = resolve;
      });
    });

    const tracks = [
      playlistTrackRowFactory.opening({
        youtube_id: null,
        youtube_id_user_set: false,
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
      }),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
        youtube_id: null,
        youtube_id_user_set: false,
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
      }),
      playlistTrackRowFactory.opening({
        track_key: "9001:A3",
        track_position: "A3",
        sort_order: 3,
        track_title: "Third",
        youtube_id: null,
        youtube_id_user_set: false,
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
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
    result.current.syncPlaylistQueueToTrackOrder(tracks);

    resolveEmbed?.(detail);

    await waitFor(() => {
      expect(mockReplaceUpcomingQueue).toHaveBeenCalledTimes(1);
    });
  });

  it("when upcoming enrich finishes after Next, does not restore the consumed playlist row", async () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const detail = buildE2eReleaseDetailWithYoutubeVideoId(
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_ALBUM_ONE,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    let resolveEmbed: ((value: typeof detail) => void) | undefined;

    mockApi.discogsRelease.mockImplementation(() => {
      return new Promise((resolve) => {
        resolveEmbed = resolve;
      });
    });

    const firstTrack = playlistTrackRowFactory.opening({
      youtube_id: "abc12345678",
      youtube_id_user_set: true,
    });
    const secondTrack = playlistTrackRowFactory.opening({
      track_key: "9001:A2",
      track_position: "A2",
      sort_order: 2,
      track_title: "Second",
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    });
    const thirdTrack = playlistTrackRowFactory.opening({
      track_key: "9001:A3",
      track_position: "A3",
      sort_order: 3,
      track_title: "Third",
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    });
    const tracks = [firstTrack, secondTrack, thirdTrack];
    const remainingUpcoming = createQueueItem({
      release,
      trackPosition: "A3",
      trackTitle: "Third",
    });

    const { result, rerender } = renderPlaylistPlaybackHook();

    result.current.playPlaylistTrack(firstTrack, tracks);

    await waitFor(() => {
      expect(mockStartPlayback).toHaveBeenCalledWith(
        expect.objectContaining({
          trackPosition: "A1",
          upcomingQueue: [
            expect.objectContaining({ trackPosition: "A2" }),
            expect.objectContaining({ trackPosition: "A3" }),
          ],
        }),
      );
    });

    playbackSession.queue = [remainingUpcoming];
    rerender();

    await waitFor(() => {
      expect(mockApi.discogsRelease).toHaveBeenCalled();
    });

    resolveEmbed?.(detail);

    await waitFor(() => {
      expect(queryClient.getQueryData(["discogsRelease", "900001"])).toEqual(
        detail,
      );
    });

    const restoredConsumedRow = mockReplaceUpcomingQueue.mock.calls.some(
      (call) =>
        Array.isArray(call[0]) &&
        call[0].some((item: PlaybackQueueItem) => item.trackPosition === "A2"),
    );

    expect(restoredConsumedRow).toBe(false);
  });

  it("warmPlaylistTrackPlayback no-ops when the row has no Discogs release id", () => {
    const prefetchQuery = jest.spyOn(queryClient, "prefetchQuery");
    mockUseAllReleases.mockReturnValueOnce([]);

    const { result } = renderPlaylistPlaybackHook();

    result.current.warmPlaylistTrackPlayback(
      playlistTrackRowFactory.opening({
        discogs_release_id: null,
        youtube_id: null,
      }),
    );

    expect(prefetchQuery).not.toHaveBeenCalled();
    prefetchQuery.mockRestore();
  });
});
