const mockStartPlayback = jest.fn();
let useMockReleasePlaybackActions = false;

jest.mock("src/context/releasePlayback.context", () => {
  const actual = jest.requireActual<
    typeof import("src/context/releasePlayback.context")
  >("src/context/releasePlayback.context");

  return {
    ...actual,
    useReleasePlaybackActions: (
      ...args: Parameters<typeof actual.useReleasePlaybackActions>
    ) => {
      const actions = actual.useReleasePlaybackActions(...args);

      if (!useMockReleasePlaybackActions) {
        return actions;
      }

      return {
        ...actions,
        startPlayback: mockStartPlayback,
      };
    },
  };
});

jest.mock("src/api/urls", () => ({
  api: {
    discogsRelease: jest.fn(),
  },
}));

jest.mock("next/navigation", () => ({
  ...jest.requireActual<typeof import("next/navigation")>("next/navigation"),
  useRouter: () => ({
    back: jest.fn(),
    forward: jest.fn(),
    prefetch: jest.fn(),
    push: jest.fn(),
    refresh: jest.fn(),
    replace: jest.fn(),
  }),
  usePathname: () => "/release/249504",
  useSearchParams: () => new URLSearchParams(),
}));

import type { ReactNode } from "react";
import { api } from "src/api/urls";
import { PlaybackProvidersShell } from "src/components/PlaybackProvidersShell.component";
import { usePublicReleaseListenPageState } from "src/components/PublicReleasePage/usePublicReleaseListenPageState.hook";
import { useReleasePlaybackActions } from "src/context/releasePlayback.context";
import { useReleasePlaybackState } from "src/context/useReleasePlaybackState.hook";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { testUnauthenticatedAuthState } from "src/tests/utils/testProviders";
import { act, renderFeatureHook, waitFor } from "test-utils";

const mockDiscogsReleaseApi = jest.mocked(api.discogsRelease);

describe("usePublicReleaseListenPageState", () => {
  const releaseId = "249504";

  const playableReleaseDetail = () =>
    discogsReleaseJsonFactory.withTracklistAndVideos({
      id: Number(releaseId),
      videos: [
        discogsVideoFactory.youtube({
          title: "Never Gonna Give You Up",
          uri: "https://www.youtube.com/watch?v=te2jJncBVG4",
        }),
        discogsVideoFactory.youtube({
          title: "Never Gonna Give You Up (Instrumental)",
          uri: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        }),
      ],
    });

  const renderListenHook = (
    initialDiscogsReleaseDetail?: ReturnType<
      typeof discogsReleaseJsonFactory.withTracklistAndVideos
    >,
  ) =>
    renderFeatureHook(
      () =>
        usePublicReleaseListenPageState({
          releaseId,
          ...(initialDiscogsReleaseDetail !== undefined
            ? { initialDiscogsReleaseDetail }
            : {}),
        }),
      {
        authInitialState: testUnauthenticatedAuthState,
        includeCollectionSync: false,
        wrapper: ({ children }: { children: ReactNode }) => (
          <PlaybackProvidersShell>{children}</PlaybackProvidersShell>
        ),
      },
    );

  const renderListenAndPlayback = (
    initialDiscogsReleaseDetail: ReturnType<
      typeof discogsReleaseJsonFactory.withTracklistAndVideos
    >,
  ) =>
    renderFeatureHook(
      () => ({
        listen: usePublicReleaseListenPageState({
          releaseId,
          initialDiscogsReleaseDetail,
        }),
        playback: useReleasePlaybackState(),
        playbackActions: useReleasePlaybackActions(),
      }),
      {
        authInitialState: testUnauthenticatedAuthState,
        includeCollectionSync: false,
        includeCrate: true,
        wrapper: ({ children }: { children: ReactNode }) => (
          <PlaybackProvidersShell>{children}</PlaybackProvidersShell>
        ),
      },
    );

  beforeEach(() => {
    useMockReleasePlaybackActions = false;
    jest.clearAllMocks();
  });

  it("when initialDiscogsReleaseDetail matches releaseId, exposes detail and does not stay in skeleton state", async () => {
    const initial = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: Number(releaseId),
    });
    mockApiResponse(
      true,
      mockDiscogsReleaseApi,
      initial,
      new Error("Discogs release request failed"),
    );

    const { result } = renderListenHook(initial);

    await waitFor(() => {
      expect(result.current.detail).not.toBeNull();
    });

    expect(result.current.isPendingSkeleton).toBe(false);
    expect(result.current.detail?.title).toBe("Never Gonna Give You Up");
    expect(mockDiscogsReleaseApi).not.toHaveBeenCalled();
  });

  it("when detail includes a primary images entry, coverHeroUrl uses that URI instead of thumb", async () => {
    const initial = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: Number(releaseId),
      thumb: "https://i.discogs.com/thumb-fallback.jpg",
      images: [
        { type: "primary", uri: "https://i.discogs.com/primary-cover.jpg" },
      ],
    });
    mockApiResponse(
      true,
      mockDiscogsReleaseApi,
      initial,
      new Error("Discogs release request failed"),
    );

    const { result } = renderListenHook(initial);

    await waitFor(() => {
      expect(result.current.detail).not.toBeNull();
    });

    expect(result.current.coverHeroUrl).toBe(
      "https://i.discogs.com/primary-cover.jpg",
    );
  });

  it("when no initial detail, calls api.discogsRelease and resolves detail after fetch", async () => {
    mockApiResponse(
      true,
      mockDiscogsReleaseApi,
      discogsReleaseJsonFactory.withTracklistAndVideos({
        id: Number(releaseId),
      }),
      new Error("Discogs release request failed"),
    );

    const { result } = renderListenHook();

    await waitFor(() => {
      expect(result.current.detail).not.toBeNull();
    });

    expect(mockDiscogsReleaseApi).toHaveBeenCalledWith(releaseId, {
      publicShare: true,
    });
    expect(result.current.isPendingSkeleton).toBe(false);
  });

  it("when a public release track is played, passes playbackSurface public_release to startPlayback", async () => {
    const initial = playableReleaseDetail();
    mockApiResponse(
      true,
      mockDiscogsReleaseApi,
      initial,
      new Error("Discogs release request failed"),
    );

    useMockReleasePlaybackActions = true;

    const { result } = renderFeatureHook(
      () =>
        usePublicReleaseListenPageState({
          releaseId,
          initialDiscogsReleaseDetail: initial,
        }),
      {
        authInitialState: testUnauthenticatedAuthState,
        includeCollectionSync: false,
        includeCrate: true,
        wrapper: ({ children }: { children: ReactNode }) => (
          <PlaybackProvidersShell>{children}</PlaybackProvidersShell>
        ),
      },
    );

    await waitFor(() => {
      expect(result.current.orderedTracks).toHaveLength(2);
    });

    const trackB = result.current.orderedTracks.find(
      (track) => track.track_position === "B",
    );

    expect(trackB).toBeDefined();

    if (!trackB) {
      return;
    }

    act(() => {
      result.current.handlePlayTrack(trackB);
    });

    expect(mockStartPlayback).toHaveBeenCalledWith(
      expect.objectContaining({ playbackSurface: "public_release" }),
    );
  });

  it("when a public release track is played, starts that track without playlist playback", async () => {
    const initial = playableReleaseDetail();
    mockApiResponse(
      true,
      mockDiscogsReleaseApi,
      initial,
      new Error("Discogs release request failed"),
    );

    const { result } = renderListenAndPlayback(initial);

    await waitFor(() => {
      expect(result.current.listen.orderedTracks).toHaveLength(2);
    });

    const trackB = result.current.listen.orderedTracks.find(
      (track) => track.track_position === "B",
    );

    expect(trackB).toBeDefined();

    if (!trackB) {
      return;
    }

    act(() => {
      result.current.listen.handlePlayTrack(trackB);
    });

    await waitFor(() => {
      expect(result.current.playback.activeTrackPosition).toBe("B");
    });

    expect(result.current.playback.activePlaybackTitle).toContain(
      "Never Gonna Give You Up (Instrumental)",
    );
  });

  it("when Play All is pressed, starts the first playable public release track", async () => {
    const initial = playableReleaseDetail();
    mockApiResponse(
      true,
      mockDiscogsReleaseApi,
      initial,
      new Error("Discogs release request failed"),
    );

    const { result } = renderListenAndPlayback(initial);

    await waitFor(() => {
      expect(result.current.listen.playableTrackCount).toBe(2);
    });

    act(() => {
      result.current.listen.handlePlayAll();
    });

    await waitFor(() => {
      expect(result.current.playback.activeTrackPosition).toBe("A");
    });

    await waitFor(() => {
      expect(
        result.current.playback.queue.map((item) => item.trackPosition),
      ).toEqual(["B"]);
    });
  });

  it("when Play All is pressed after a curated queue, rebuilds upcoming from the public release album", async () => {
    const initial = playableReleaseDetail();
    mockApiResponse(
      true,
      mockDiscogsReleaseApi,
      initial,
      new Error("Discogs release request failed"),
    );

    const { result } = renderListenAndPlayback(initial);

    await waitFor(() => {
      expect(result.current.listen.playableTrackCount).toBe(2);
    });

    const trackA = result.current.listen.orderedTracks.find(
      (track) => track.track_position === "A",
    );

    expect(trackA).toBeDefined();

    if (!trackA) {
      return;
    }

    act(() => {
      result.current.listen.handlePlayTrack(trackA);
    });

    await waitFor(() => {
      expect(result.current.playback.activeTrackPosition).toBe("A");
    });

    act(() => {
      result.current.playbackActions.addToQueue({
        release: releaseFactory.withDisplayDefaults({ id: 111 }),
        trackPosition: "Z1",
        trackTitle: "Curated extra",
      });
    });

    await waitFor(() => {
      expect(
        result.current.playback.queue.some(
          (item) => item.trackPosition === "Z1",
        ),
      ).toBe(true);
    });

    act(() => {
      result.current.listen.handlePlayAll();
    });

    await waitFor(() => {
      expect(result.current.playback.activeTrackPosition).toBe("A");
    });

    await waitFor(() => {
      expect(
        result.current.playback.queue.map((item) => item.trackPosition),
      ).toEqual(["B"]);
    });
  });
});
