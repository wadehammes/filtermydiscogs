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
    recordPublicPlaylistPlay: jest.fn(),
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
  usePathname: () => "/playlist/playlist-public-1",
  useSearchParams: () => new URLSearchParams(),
}));

import type { ReactNode } from "react";
import { api } from "src/api/urls";
import { PlaybackProvidersShell } from "src/components/PlaybackProvidersShell.component";
import { usePublicPlaylistPlayback } from "src/components/PublicPlaylist/usePublicPlaylistPlayback.hook";
import { useReleasePlaybackState } from "src/context/useReleasePlaybackState.hook";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { testUnauthenticatedAuthState } from "src/tests/utils/testProviders";
import { act, renderFeatureHook, waitFor } from "test-utils";

const mockDiscogsReleaseApi = jest.mocked(api.discogsRelease);
const mockRecordPublicPlaylistPlayApi = jest.mocked(
  api.recordPublicPlaylistPlay,
);

describe("usePublicPlaylistPlayback", () => {
  const playlistId = "playlist-public-1";
  const firstRelease = releaseFactory.withDisplayDefaults({
    instance_id: "9001",
  });
  const secondRelease = releaseFactory.withDisplayDefaults({
    instance_id: "9002",
  });
  const orderedTracks = [
    playlistTrackRowFactory.opening({
      instance_id: "9001",
      track_key: "9001:A",
      track_position: "A",
      youtube_id: "q-GedQ1iT3U",
    }),
    playlistTrackRowFactory.opening({
      instance_id: "9002",
      track_key: "9002:B",
      track_position: "B",
      track_title: "I Wanna Dance",
      sort_order: 2,
      youtube_id: "5ynnHPjoeDE",
    }),
  ];

  const renderPlaybackHook = () =>
    renderFeatureHook(
      () => ({
        playlistPlayback: usePublicPlaylistPlayback({
          playlistId,
          orderedTracks,
          releases: [firstRelease, secondRelease],
        }),
        playback: useReleasePlaybackState(),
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
    mockApiResponse(
      true,
      mockRecordPublicPlaylistPlayApi,
      {
        ok: true,
        shareStats: { publicViewCount: 0, publicPlayCount: 1 },
      },
      new Error("Public playlist play request failed"),
    );
    mockApiResponse(
      false,
      mockDiscogsReleaseApi,
      undefined,
      new Error("Discogs release request failed"),
    );
  });

  it("when a public playlist row is played, passes playbackSurface public_playlist to startPlayback", () => {
    useMockReleasePlaybackActions = true;

    const { result } = renderFeatureHook(
      () =>
        usePublicPlaylistPlayback({
          playlistId,
          orderedTracks,
          releases: [firstRelease, secondRelease],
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

    const secondTrack = orderedTracks[1];

    expect(secondTrack).toBeDefined();

    if (!secondTrack) {
      return;
    }

    act(() => {
      result.current.playTrack(secondTrack);
    });

    expect(mockStartPlayback).toHaveBeenCalledWith(
      expect.objectContaining({ playbackSurface: "public_playlist" }),
    );
  });

  it("when a second public playlist row is played, starts that row and queues the remaining payload rows", async () => {
    const { result } = renderPlaybackHook();
    const secondTrack = orderedTracks[1];

    expect(secondTrack).toBeDefined();

    if (!secondTrack) {
      return;
    }

    act(() => {
      result.current.playlistPlayback.playTrack(secondTrack);
    });

    await waitFor(() => {
      expect(result.current.playback.activePlaybackTitle).toContain(
        "I Wanna Dance",
      );
    });

    expect(result.current.playback.pendingTrackPosition).toBe("B");
    expect(result.current.playback.playbackVideoId).toBe("5ynnHPjoeDE");
    expect(result.current.playback.queue).toHaveLength(0);
    expect(mockRecordPublicPlaylistPlayApi).toHaveBeenCalledWith(
      playlistId,
      expect.anything(),
    );
  });

  it("when Play All is pressed, starts the first payload row and queues the remaining rows", async () => {
    const { result } = renderPlaybackHook();

    act(() => {
      result.current.playlistPlayback.playAll();
    });

    await waitFor(() => {
      expect(result.current.playback.activePlaybackTitle).toContain("Opening");
    });

    expect(result.current.playback.playbackVideoId).toBe("q-GedQ1iT3U");

    await waitFor(() => {
      expect(
        result.current.playback.queue.map((item) => item.trackTitle),
      ).toEqual(["I Wanna Dance"]);
    });
  });
});
