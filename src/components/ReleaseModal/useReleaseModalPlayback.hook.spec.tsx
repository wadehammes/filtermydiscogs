import { beforeEach, describe, expect, it } from "@jest/globals";
import type { ReactNode } from "react";
import { api } from "src/api/urls";
import type { ReleaseModalReleaseDetailQueryState } from "src/components/ReleaseModal/usePublicReleaseModalReleaseDetailQuery.hook";
import { useReleaseModalPlayback } from "src/components/ReleaseModal/useReleaseModalPlayback.hook";
import {
  ReleasePlaybackProvider,
  useReleasePlayback,
} from "src/context/releasePlayback.context";
import { TrackStatsQueryKeys } from "src/hooks/queries/querykeys.constants";
import { artistFactory } from "src/tests/factories/Artist.factory";
import { basicInformationFactory } from "src/tests/factories/BasicInformation.factory";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { trackYoutubeOverrideTargetFactory } from "src/tests/factories/TrackYoutubeOverrideTarget.factory";
import { setupMockMatchMedia } from "src/tests/mocks/mockMatchMedia.mock";
import { setupDefaultCrateApiMocks } from "src/tests/mocks/setupDefaultCrateApiMocks";
import { setupFetchDiscogsReleaseMock } from "src/tests/mocks/setupFetchDiscogsReleaseMock";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import { createTestQueryClient } from "src/tests/utils/testQueryClient";
import { getPreviewTrackPosition } from "src/utils/releasePlayback";
import { buildTrackKey } from "src/utils/userTrack";
import { act, renderHook, waitFor } from "test-utils";

jest.mock("src/api/urls");
jest.mock("src/utils/toast", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    dismiss: jest.fn(),
  },
}));

import { toast } from "src/utils/toast";

const mockToastSuccess = jest.mocked(toast.success);

const mockApi = jest.mocked(api);

const RELEASE_ID = 249504;
const OTHER_RELEASE_ID = 100002;

const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
  id: RELEASE_ID,
});

const setupTwoPlayableTrackReleaseMock = () => {
  setupFetchDiscogsReleaseMock(mockApi, {
    ...releaseDetail,
    videos: [
      discogsVideoFactory.youtube({
        description: "Rick Astley - Never Gonna Give You Up",
        duration: 330,
        title: "Rick Astley - Never Gonna Give You Up",
        uri: "https://www.youtube.com/watch?v=te2jJncBVG4",
      }),
      discogsVideoFactory.youtube({
        description: "Rick Astley - Never Gonna Give You Up (Instrumental)",
        duration: 330,
        title: "Rick Astley - Never Gonna Give You Up (Instrumental)",
        uri: "https://www.youtube.com/watch?v=abc12345678",
      }),
    ],
  });
};

const otherReleaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
  id: OTHER_RELEASE_ID,
  title: "Other Album",
  tracklist: [
    discogsTrackFactory.build({
      position: "A1",
      title: "Modal Track One",
      duration: "4:00",
      type_: "track",
    }),
    discogsTrackFactory.build({
      position: "A2",
      title: "Modal Track Two",
      duration: "3:45",
      type_: "track",
    }),
  ],
  videos: [
    discogsVideoFactory.youtube({
      description: "Modal Track One",
      duration: 240,
      title: "Modal Track One",
      uri: "https://www.youtube.com/watch?v=modalTrackOne1",
    }),
  ],
});

const collectionRelease = releaseFactory.withDisplayDefaults({
  basic_information: basicInformationFactory.build({
    id: RELEASE_ID,
    title: "Never Gonna Give You Up",
    resource_url: `https://api.discogs.com/releases/${RELEASE_ID}`,
  }),
});

const otherCollectionRelease = releaseFactory.withDisplayDefaults({
  instance_id: "modal-release-instance",
  basic_information: basicInformationFactory.build({
    id: OTHER_RELEASE_ID,
    title: "Other Album",
    resource_url: `https://api.discogs.com/releases/${OTHER_RELEASE_ID}`,
    artists: [artistFactory.build({ name: "Modal Artist" })],
  }),
});

const createWrapper = () => {
  return ({ children }: { children: ReactNode }) => (
    <TestProviders authInitialState={testAuthenticatedAuthState}>
      <ReleasePlaybackProvider>{children}</ReleasePlaybackProvider>
    </TestProviders>
  );
};

describe("useReleaseModalPlayback", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    localStorage.clear();
    setupMockMatchMedia({ desktop: true });
    setupDefaultCrateApiMocks(mockApi);
    setupFetchDiscogsReleaseMock(mockApi, releaseDetail);
  });

  it("when releaseDetailQuery is provided, uses injected detail without fetching release detail", () => {
    const releaseDetailQuery: ReleaseModalReleaseDetailQueryState = {
      releaseDetail,
      isLoading: false,
      isError: false,
      releaseDetailError: undefined,
      refetch: jest.fn(),
    };

    const { result } = renderHook(
      () =>
        useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
          releaseDetailQuery,
        }),
      { wrapper: createWrapper() },
    );

    expect(mockApi.discogsRelease).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.tracks.length).toBeGreaterThan(0);
  });

  it("resolves tracks immediately when the modal reopens with cached release detail", async () => {
    const { result, rerender } = renderHook(
      ({ isOpen }: { isOpen: boolean }) =>
        useReleaseModalPlayback({
          release: collectionRelease,
          isOpen,
        }),
      {
        initialProps: { isOpen: true },
        wrapper: createWrapper(),
      },
    );

    await waitFor(() => {
      expect(result.current.tracks.length).toBeGreaterThan(0);
    });

    rerender({ isOpen: false });

    rerender({ isOpen: true });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.tracks.length).toBeGreaterThan(0);
  });

  it("loads the modal tracklist while a different release plays in the dock", async () => {
    setupFetchDiscogsReleaseMock(mockApi, releaseDetail, {
      [String(OTHER_RELEASE_ID)]: otherReleaseDetail,
    });

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: otherCollectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    act(() => {
      result.current.playback.startPlayback({
        release: collectionRelease,
        trackPosition: "A",
        trackTitle: "Never Gonna Give You Up",
      });
    });

    await waitFor(() => {
      expect(result.current.playback.isPlaying).toBe(true);
      expect(result.current.modal.isPlayingThisReleaseInBar).toBe(false);
    });

    await waitFor(() => {
      expect(result.current.modal.tracks.length).toBeGreaterThan(0);
    });

    expect(result.current.modal.isLoading).toBe(false);
    expect(result.current.modal.tracks.map((track) => track.position)).toEqual([
      "A1",
      "A2",
    ]);
  });

  it("when opening YouTube override on a track without a Discogs embed, exposes an override target with the persisted track key and no default embed", async () => {
    setupFetchDiscogsReleaseMock(mockApi, releaseDetail, {
      [String(OTHER_RELEASE_ID)]: otherReleaseDetail,
    });

    const { result } = renderHook(
      () =>
        useReleaseModalPlayback({
          release: otherCollectionRelease,
          isOpen: true,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.tracks.map((track) => track.position)).toEqual([
        "A1",
        "A2",
      ]);
    });

    expect(result.current.isTrackPlayable("A2")).toBe(false);
    expect(result.current.isTrackPlayable("A1")).toBe(true);

    act(() => {
      result.current.openTrackYoutubeOverride("A2");
    });

    expect(result.current.youtubeOverrideTarget).toEqual(
      trackYoutubeOverrideTargetFactory.fromReleaseTrack({
        release: otherCollectionRelease,
        trackPosition: "A2",
        trackTitle: "Modal Track Two",
        discogsReleaseId: OTHER_RELEASE_ID,
      }),
    );
  });

  it("when opening YouTube override on a track with a Discogs embed and no saved link, marks hasDefaultYoutubeEmbed on the target", async () => {
    setupFetchDiscogsReleaseMock(mockApi, releaseDetail, {
      [String(OTHER_RELEASE_ID)]: otherReleaseDetail,
    });

    const { result } = renderHook(
      () =>
        useReleaseModalPlayback({
          release: otherCollectionRelease,
          isOpen: true,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.isTrackPlayable("A1")).toBe(true);
    });

    act(() => {
      result.current.openTrackYoutubeOverride("A1");
    });

    const { initialPreviewVideoId: _preview, ...expectedOverrideTarget } =
      trackYoutubeOverrideTargetFactory.fromReleaseTrack({
        release: otherCollectionRelease,
        trackPosition: "A1",
        trackTitle: "Modal Track One",
        discogsReleaseId: OTHER_RELEASE_ID,
        hasDefaultYoutubeEmbed: true,
      });

    expect(result.current.youtubeOverrideTarget).toMatchObject(
      expectedOverrideTarget,
    );
    expect(result.current.youtubeOverrideTarget?.initialPreviewVideoId).toEqual(
      expect.any(String),
    );
  });

  it("does not show loading after clear queue, stop playback, and reopening the modal", async () => {
    const { result, rerender } = renderHook(
      ({ isOpen }: { isOpen: boolean }) => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen,
        }),
        playback: useReleasePlayback(),
      }),
      {
        initialProps: { isOpen: true },
        wrapper: createWrapper(),
      },
    );

    await waitFor(() => {
      expect(result.current.modal.tracks.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.modal.handleTrackSelect("A");
    });

    await waitFor(() => {
      expect(result.current.playback.isPlaying).toBe(true);
    });

    act(() => {
      result.current.playback.clearQueue();
      result.current.playback.stopPlayback();
    });

    rerender({ isOpen: false });
    rerender({ isOpen: true });

    expect(result.current.modal.isLoading).toBe(false);
    expect(result.current.modal.tracks.length).toBeGreaterThan(0);
    expect(mockApi.discogsRelease).toHaveBeenCalledTimes(1);
  });

  it("does not show loading skeleton when the release query is disabled", () => {
    const { result } = renderHook(
      () =>
        useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: false,
        }),
      { wrapper: createWrapper() },
    );

    expect(result.current.isLoading).toBe(false);
    expect(mockApi.discogsRelease).not.toHaveBeenCalled();
  });

  it("does not show loading skeleton when the release id cannot be resolved", () => {
    const releaseWithoutId = releaseFactory.withDisplayDefaults({
      basic_information: basicInformationFactory.build({
        id: 0,
        resource_url: "https://example.com/not-a-release",
      }),
    });

    const { result } = renderHook(
      () =>
        useReleaseModalPlayback({
          release: releaseWithoutId,
          isOpen: true,
        }),
      { wrapper: createWrapper() },
    );

    expect(result.current.isLoading).toBe(false);
    expect(mockApi.discogsRelease).not.toHaveBeenCalled();
  });

  it("tracklist loading lifecycle does not treat idle pending state as loading when the query is disabled", () => {
    const { result } = renderHook(
      () =>
        useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: false,
        }),
      { wrapper: createWrapper() },
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.tracks).toEqual([]);
    expect(mockApi.discogsRelease).not.toHaveBeenCalled();
  });

  it("tracklist loading lifecycle shows loading only while the first fetch is in flight", async () => {
    let resolveFetch!: (value: typeof releaseDetail) => void;

    mockApi.discogsRelease.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const { result } = renderHook(
      () =>
        useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
      { wrapper: createWrapper() },
    );

    expect(result.current.isLoading).toBe(true);
    expect(result.current.tracks).toEqual([]);

    await act(async () => {
      resolveFetch(releaseDetail);
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.tracks.length).toBeGreaterThan(0);
    });
  });

  it("tracklist loading lifecycle fetches release detail when the modal opens with an empty cache", async () => {
    const { result, rerender } = renderHook(
      ({ isOpen }: { isOpen: boolean }) =>
        useReleaseModalPlayback({
          release: collectionRelease,
          isOpen,
        }),
      {
        initialProps: { isOpen: false },
        wrapper: createWrapper(),
      },
    );

    expect(mockApi.discogsRelease).not.toHaveBeenCalled();

    rerender({ isOpen: true });

    expect(mockApi.discogsRelease).toHaveBeenCalledWith(String(RELEASE_ID));

    await waitFor(() => {
      expect(result.current.tracks.length).toBeGreaterThan(0);
      expect(result.current.isLoading).toBe(false);
    });
  });

  it("tracklist loading lifecycle loads tracklist data when switching to a different release in the modal", async () => {
    setupFetchDiscogsReleaseMock(mockApi, releaseDetail, {
      [String(OTHER_RELEASE_ID)]: otherReleaseDetail,
    });

    const { result, rerender } = renderHook(
      ({ release }: { release: typeof collectionRelease }) =>
        useReleaseModalPlayback({
          release,
          isOpen: true,
        }),
      {
        initialProps: { release: collectionRelease },
        wrapper: createWrapper(),
      },
    );

    await waitFor(() => {
      expect(result.current.tracks.length).toBeGreaterThan(0);
    });

    rerender({ release: otherCollectionRelease });

    await waitFor(() => {
      expect(result.current.tracks.map((track) => track.title)).toContain(
        "Modal Track One",
      );
    });

    expect(result.current.isLoading).toBe(false);
  });

  it("does not stay loading on reopen while the same release plays in the dock", async () => {
    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.tracks.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.modal.handleTrackSelect("A");
    });

    await waitFor(() => {
      expect(result.current.modal.isPlayingThisReleaseInBar).toBe(true);
    });

    expect(result.current.modal.isLoading).toBe(false);
    expect(result.current.modal.tracks.length).toBeGreaterThan(0);
  });

  it("starts background playback when a track row is selected", async () => {
    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.tracks.length).toBeGreaterThan(0);
    });

    expect(result.current.modal.activeTrackPosition).toBeNull();

    act(() => {
      result.current.modal.handleTrackSelect("A");
    });

    await waitFor(() => {
      expect(result.current.playback.activeTrackPosition).toBe("A");
      expect(result.current.modal.isPlayingThisReleaseInBar).toBe(true);
    });
  });

  it("toggles play and pause when the active dock track row is clicked again", async () => {
    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.tracks.length).toBeGreaterThan(0);
    });

    act(() => {
      result.current.modal.handleTrackSelect("A");
    });

    await waitFor(() => {
      expect(result.current.playback.activeTrackPosition).toBe("A");
      expect(result.current.playback.isPaused).toBe(false);
    });

    act(() => {
      result.current.modal.handleActiveTrackToggle();
    });

    expect(result.current.playback.isPaused).toBe(true);

    act(() => {
      result.current.modal.handleActiveTrackToggle();
    });

    expect(result.current.playback.isPaused).toBe(false);
  });

  it("starts release preview playback for unmatched videos", async () => {
    setupFetchDiscogsReleaseMock(mockApi, {
      ...releaseDetail,
      tracklist: [
        discogsTrackFactory.build({
          position: "A",
          title: "Unknown Track",
          duration: "3:32",
          type_: "track",
        }),
      ],
      videos: [
        discogsVideoFactory.youtube({
          description: "Full album upload",
          duration: 330,
          title: "Full Album Upload",
          uri: "https://www.youtube.com/watch?v=te2jJncBVG4",
        }),
      ],
    });

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.releasePreviewVideos).toHaveLength(1);
      expect(result.current.modal.hasPlayableTracks).toBe(false);
    });

    act(() => {
      result.current.modal.handlePreviewTrackSelect(
        result.current.modal.releasePreviewTracks[0]?.position ?? "",
      );
    });

    await waitFor(() => {
      expect(result.current.playback.isReleasePreview).toBe(true);
      expect(result.current.playback.activePlaybackTitle).toBe(
        "Full Album Upload",
      );
      expect(result.current.modal.activePreviewTrackPosition).toBe(
        result.current.modal.releasePreviewTracks[0]?.position,
      );
    });
  });

  it("when unmatched preview videos exist, fetches preview track keys and maps stats by position", async () => {
    const previewVideo = discogsVideoFactory.youtube({
      description: "Full album upload",
      duration: 330,
      title: "Full Album Upload",
      uri: "https://www.youtube.com/watch?v=te2jJncBVG4",
    });
    const previewPosition = getPreviewTrackPosition(previewVideo);
    const previewTrackKey = buildTrackKey(
      collectionRelease.instance_id,
      previewPosition,
    );

    if (!jest.isMockFunction(mockApi.fetchTrackStats)) {
      Object.assign(mockApi, { fetchTrackStats: jest.fn() });
    }

    mockApi.fetchTrackStats.mockImplementation((keys: string[]) =>
      Promise.resolve({
        stats: Object.fromEntries(
          keys.map((key) => [
            key,
            {
              play_count: 0,
              listen_count: key === previewTrackKey ? 3 : 0,
            },
          ]),
        ),
      }),
    );

    setupFetchDiscogsReleaseMock(mockApi, {
      ...releaseDetail,
      tracklist: [
        discogsTrackFactory.build({
          position: "A",
          title: "Unknown Track",
          duration: "3:32",
          type_: "track",
        }),
      ],
      videos: [previewVideo],
    });

    const queryClient = createTestQueryClient();

    const { result } = renderHook(
      () =>
        useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <TestProviders
            authInitialState={testAuthenticatedAuthState}
            queryClient={queryClient}
          >
            <ReleasePlaybackProvider>{children}</ReleasePlaybackProvider>
          </TestProviders>
        ),
      },
    );

    await waitFor(() => {
      expect(result.current.releasePreviewTracks).toHaveLength(1);
      expect(result.current.releasePreviewTracks[0]?.position).toBe(
        previewPosition,
      );
      expect(mockApi.fetchTrackStats).toHaveBeenCalledWith(
        expect.arrayContaining([
          previewTrackKey,
          buildTrackKey(collectionRelease.instance_id, "A"),
        ]),
      );
    });

    const requestedKeys = mockApi.fetchTrackStats.mock.calls.at(-1)?.[0] ?? [];
    const keysSignature = [...requestedKeys].sort().join("\0");

    act(() => {
      queryClient.setQueryData(
        TrackStatsQueryKeys.byUserAndKeys(
          testAuthenticatedAuthState.userId,
          keysSignature,
        ),
        {
          stats: Object.fromEntries(
            requestedKeys.map((key) => [
              key,
              {
                play_count: 0,
                listen_count: key === previewTrackKey ? 3 : 0,
              },
            ]),
          ),
        },
      );
    });

    await waitFor(() => {
      expect(result.current.trackStatsByPosition?.[previewPosition]).toEqual({
        listen_count: 3,
        play_count: 0,
      });
    });
  });

  it("queues preview videos from the preview tracklist", async () => {
    setupFetchDiscogsReleaseMock(mockApi, {
      ...releaseDetail,
      tracklist: [
        discogsTrackFactory.build({
          position: "A",
          title: "Unknown Track",
          duration: "3:32",
          type_: "track",
        }),
      ],
      videos: [
        discogsVideoFactory.youtube({
          description: "Full album upload",
          duration: 330,
          title: "Full Album Upload",
          uri: "https://www.youtube.com/watch?v=te2jJncBVG4",
        }),
      ],
    });

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.releasePreviewTracks).toHaveLength(1);
    });

    act(() => {
      result.current.modal.handlePreviewTrackQueue(
        result.current.modal.releasePreviewTracks[0]?.position ?? "",
      );
    });

    expect(result.current.playback.isReleasePreview).toBe(true);
    expect(result.current.playback.queue).toHaveLength(0);
    expect(mockToastSuccess).toHaveBeenCalledWith("Added 1 track to queue", {
      position: "bottom-center",
    });
  });

  it("when preview is playing, unqueue on an upcoming preview row removes only that queue item", async () => {
    setupFetchDiscogsReleaseMock(mockApi, {
      ...releaseDetail,
      tracklist: [
        discogsTrackFactory.build({
          position: "A",
          title: "Unknown Track",
          duration: "3:32",
          type_: "track",
        }),
      ],
      videos: [
        discogsVideoFactory.youtube({
          description: "First upload",
          duration: 330,
          title: "Preview One",
          uri: "https://www.youtube.com/watch?v=11111111111",
        }),
        discogsVideoFactory.youtube({
          description: "Second upload",
          duration: 320,
          title: "Preview Two",
          uri: "https://www.youtube.com/watch?v=22222222222",
        }),
      ],
    });

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.releasePreviewTracks).toHaveLength(2);
    });

    const firstPreviewPosition =
      result.current.modal.releasePreviewTracks[0]?.position ?? "";
    const secondPreviewPosition =
      result.current.modal.releasePreviewTracks[1]?.position ?? "";

    act(() => {
      result.current.modal.handlePreviewTrackSelect(firstPreviewPosition);
    });

    await waitFor(() => {
      expect(result.current.playback.isReleasePreview).toBe(true);
      expect(result.current.modal.activePreviewTrackPosition).toBe(
        firstPreviewPosition,
      );
    });

    act(() => {
      result.current.modal.handlePreviewTrackQueue(secondPreviewPosition);
    });

    await waitFor(() => {
      expect(
        result.current.modal.isPreviewTrackQueued(secondPreviewPosition),
      ).toBe(true);
      expect(result.current.playback.queue).toHaveLength(1);
    });

    act(() => {
      result.current.modal.handlePreviewTrackUnqueue(secondPreviewPosition);
    });

    expect(
      result.current.modal.isPreviewTrackQueued(secondPreviewPosition),
    ).toBe(false);
    expect(
      result.current.modal.isPreviewTrackQueued(firstPreviewPosition),
    ).toBe(true);
    expect(result.current.modal.activePreviewTrackPosition).toBe(
      firstPreviewPosition,
    );
    expect(result.current.playback.queue).toHaveLength(0);
    expect(result.current.playback.isReleasePreview).toBe(true);
  });

  it("shows a success toast when adding a single track to the queue", async () => {
    const { result } = renderHook(
      () =>
        useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.hasPlayableTracks).toBe(true);
    });

    act(() => {
      result.current.handleTrackQueue("A");
    });

    expect(mockToastSuccess).toHaveBeenCalledWith("Added 1 track to queue", {
      position: "bottom-center",
    });
  });

  it("queues every playable album track from add-all", async () => {
    setupTwoPlayableTrackReleaseMock();

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.hasPlayableTracks).toBe(true);
    });

    act(() => {
      result.current.modal.handleAddAllToQueue();
    });

    await waitFor(() => {
      expect(result.current.playback.isMiniPlayerVisible).toBe(true);
    });

    expect(result.current.playback.isPlaying).toBe(true);
    expect(result.current.playback.isPaused).toBe(false);
    expect(result.current.playback.activeTrackPosition).toBe("A");
    expect(result.current.playback.queue).toHaveLength(1);
    expect(
      result.current.playback.queue.map((item) => item.trackPosition),
    ).toEqual(["B"]);
    expect(result.current.modal.allPlayableTracksQueued).toBe(true);
    expect(mockToastSuccess).toHaveBeenCalledWith("Added 2 tracks to queue", {
      position: "bottom-center",
    });
  });

  it("removes every queued playable album track from remove-all", async () => {
    setupTwoPlayableTrackReleaseMock();

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.hasPlayableTracks).toBe(true);
    });

    act(() => {
      result.current.modal.handleAddAllToQueue();
    });

    await waitFor(() => {
      expect(result.current.modal.allPlayableTracksQueued).toBe(true);
    });

    act(() => {
      result.current.modal.handleRemoveAllFromQueue();
    });

    await waitFor(() => {
      expect(result.current.playback.isMiniPlayerVisible).toBe(false);
    });

    expect(result.current.playback.queue).toHaveLength(0);
    expect(result.current.modal.allPlayableTracksQueued).toBe(false);
    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Removed 2 tracks from queue",
      { position: "bottom-center" },
    );
  });

  it("when add-all queued, unqueue on the active track is a no-op", async () => {
    setupTwoPlayableTrackReleaseMock();

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.hasPlayableTracks).toBe(true);
    });

    act(() => {
      result.current.modal.handleAddAllToQueue();
    });

    await waitFor(() => {
      expect(result.current.modal.allPlayableTracksQueued).toBe(true);
    });

    const toastCallsBefore = mockToastSuccess.mock.calls.length;

    act(() => {
      result.current.modal.handleTrackUnqueue("A");
    });

    expect(result.current.modal.isTrackQueued("A")).toBe(true);
    expect(result.current.modal.isTrackQueued("B")).toBe(true);
    expect(result.current.playback.activeTrackPosition).toBe("A");
    expect(result.current.playback.queue).toHaveLength(1);
    expect(mockToastSuccess.mock.calls.length).toBe(toastCallsBefore);
    expect(result.current.modal.isTrackUnqueueable("A")).toBe(false);
    expect(result.current.modal.isTrackUnqueueable("B")).toBe(true);
  });

  it("when the active track is queued again, it is appended to up next", async () => {
    setupTwoPlayableTrackReleaseMock();

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.hasPlayableTracks).toBe(true);
    });

    act(() => {
      result.current.modal.handleTrackSelect("A");
    });

    await waitFor(() => {
      expect(result.current.playback.activeTrackPosition).toBe("A");
    });

    act(() => {
      result.current.modal.handleTrackQueue("A");
    });

    await waitFor(() => {
      expect(
        result.current.playback.queue.some(
          (item) => item.trackPosition === "A",
        ),
      ).toBe(true);
    });

    expect(result.current.modal.isTrackUnqueueable("A")).toBe(true);
  });

  it("when add-all queued, unqueue on an upcoming track leaves the current track playing", async () => {
    setupTwoPlayableTrackReleaseMock();

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.hasPlayableTracks).toBe(true);
    });

    act(() => {
      result.current.modal.handleAddAllToQueue();
    });

    await waitFor(() => {
      expect(result.current.modal.allPlayableTracksQueued).toBe(true);
    });

    act(() => {
      result.current.modal.handleTrackUnqueue("B");
    });

    expect(result.current.modal.isTrackQueued("A")).toBe(true);
    expect(result.current.modal.isTrackQueued("B")).toBe(false);
    expect(result.current.playback.activeTrackPosition).toBe("A");
    expect(result.current.playback.isMiniPlayerVisible).toBe(true);
    expect(result.current.playback.queue).toHaveLength(0);
  });

  it("when add-all queued, remove-all clears playback including the active track", async () => {
    setupTwoPlayableTrackReleaseMock();

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.hasPlayableTracks).toBe(true);
    });

    act(() => {
      result.current.modal.handleAddAllToQueue();
    });

    await waitFor(() => {
      expect(result.current.modal.allPlayableTracksQueued).toBe(true);
    });

    act(() => {
      result.current.modal.handleRemoveAllFromQueue();
    });

    await waitFor(() => {
      expect(result.current.playback.isMiniPlayerVisible).toBe(false);
    });

    expect(result.current.modal.isTrackQueued("A")).toBe(false);
    expect(result.current.modal.isTrackQueued("B")).toBe(false);
    expect(result.current.playback.queue).toHaveLength(0);
  });

  it("removes a single upcoming album track while another track is playing", async () => {
    setupTwoPlayableTrackReleaseMock();

    const { result } = renderHook(
      () => ({
        modal: useReleaseModalPlayback({
          release: collectionRelease,
          isOpen: true,
        }),
        playback: useReleasePlayback(),
      }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.modal.hasPlayableTracks).toBe(true);
    });

    act(() => {
      result.current.modal.handleTrackSelect("A");
    });

    await waitFor(() => {
      expect(result.current.playback.activeTrackPosition).toBe("A");
    });

    act(() => {
      result.current.modal.handleTrackQueue("B");
    });

    await waitFor(() => {
      expect(result.current.modal.isTrackQueued("B")).toBe(true);
    });

    act(() => {
      result.current.modal.handleTrackUnqueue("B");
    });

    expect(result.current.modal.isTrackQueued("B")).toBe(false);
    expect(result.current.modal.isTrackQueued("A")).toBe(true);
    expect(result.current.playback.activeTrackPosition).toBe("A");
    expect(result.current.playback.queue).toHaveLength(0);
    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Removed 1 track from queue",
      { position: "bottom-center" },
    );
  });
});
