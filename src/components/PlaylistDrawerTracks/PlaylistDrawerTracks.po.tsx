import type { DragEndEvent } from "@dnd-kit/core";
import type { RenderResult } from "@testing-library/react";
import { api } from "src/api/urls";
import { PlaylistDrawerProvider } from "src/components/PlaylistDrawer/PlaylistDrawer.context";
import { PlaylistDrawerTracks } from "src/components/PlaylistDrawerTracks/PlaylistDrawerTracks.component";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  mockApiResponse,
  mockPendingApiResponse,
} from "src/tests/mocks/mockApiResponse";
import { setupMockMatchMedia } from "src/tests/mocks/mockMatchMedia.mock";
import { setupDefaultCrateApiMocks } from "src/tests/mocks/setupDefaultCrateApiMocks";
import { setupDefaultPlaylistApiMocks } from "src/tests/mocks/setupDefaultPlaylistApiMocks";
import { E2E_PLAYLIST_ID } from "src/tests/msw/e2ePlaylist.constants";
import { ReleasePlaybackTestTree } from "src/tests/utils/releasePlaybackTestTree";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import type { PlaylistDetail } from "src/types/playlist.types";
import { render } from "test-utils";

jest.mock("src/api/urls");

export const mockPlayPlaylistTrack = jest.fn();
export const mockSyncPlaylistQueueToTrackOrder = jest.fn();
export const mockWarmPlaylistTrackPlayback = jest.fn();

jest.mock("src/hooks/usePlaylistPlayback.hook", () => ({
  usePlaylistPlayback: () => ({
    playPlaylistTrack: (...args: unknown[]) => mockPlayPlaylistTrack(...args),
    syncPlaylistQueueToTrackOrder: (...args: unknown[]) =>
      mockSyncPlaylistQueueToTrackOrder(...args),
    warmPlaylistTrackPlayback: (...args: unknown[]) =>
      mockWarmPlaylistTrackPlayback(...args),
  }),
}));

export let capturePlaylistDrawerDragEnd:
  | ((event: DragEndEvent) => void)
  | undefined;

jest.mock("@dnd-kit/core", () => {
  const actual = jest.requireActual(
    "@dnd-kit/core",
  ) as typeof import("@dnd-kit/core");
  return {
    ...actual,
    DndContext: ({
      onDragEnd,
      children,
    }: {
      onDragEnd?: (event: DragEndEvent) => void;
      children: React.ReactNode;
    }) => {
      capturePlaylistDrawerDragEnd = onDragEnd;
      return <div>{children}</div>;
    },
  };
});

jest.mock("src/utils/lastPlayedPlaylistStorage", () => ({
  writeLastPlayedPlaylistId: jest.fn(),
}));

const collectionRelease = releaseFactory.withDisplayDefaults({
  instance_id: "9001",
});

jest.mock("src/hooks/useFilterAtoms.hook", () => ({
  useAllReleases: () => [collectionRelease],
}));

const mockApi = jest.mocked(api);
const playlistsApiError = new Error("Playlists API request failed");

export class PlaylistDrawerTracksPageObject extends BasePageObject {
  public readonly mockApi = mockApi;
  public testId = "fmdPlaylistDrawerTracks";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    this.setupMocks();
  }

  setupMocks(): void {
    jest.clearAllMocks();
    capturePlaylistDrawerDragEnd = undefined;
    setupDefaultCrateApiMocks(mockApi);
    setupDefaultPlaylistApiMocks(mockApi);
    if (jest.isMockFunction(mockApi.reorderPlaylistTracks)) {
      mockApiResponse(
        true,
        mockApi.reorderPlaylistTracks,
        undefined,
        playlistsApiError,
      );
    }
    setupMockMatchMedia({ desktop: true });
  }

  mockDiscogsReleaseDetail(
    detail: Awaited<ReturnType<typeof mockApi.discogsRelease>>,
  ): void {
    mockApi.discogsRelease.mockResolvedValue(detail);
  }

  get apiMock(): jest.Mocked<typeof api> {
    return mockApi;
  }

  mockActivePlaylistWithTracks(tracks: PlaylistDetail["tracks"]): void {
    const playlist = playlistDetailFactory.withTracks(tracks, {
      id: E2E_PLAYLIST_ID,
    });
    mockApiResponse(true, mockApi.playlist, playlist, playlistsApiError);
    this.mockRemoveTrackFromPlaylist(playlist);
  }

  mockActivePlaylistWithPlayableTracks(
    tracks: PlaylistDetail["tracks"] = [
      playlistTrackRowFactory.opening({
        youtube_id: E2E_EMBED_MOCK_VIDEO_IDS.normal,
      }),
    ],
  ): PlaylistDetail {
    const playlist = playlistDetailFactory.withTracks(tracks, {
      id: E2E_PLAYLIST_ID,
    });
    mockApiResponse(true, mockApi.playlist, playlist, playlistsApiError);
    this.mockRemoveTrackFromPlaylist(playlist);
    return playlist;
  }

  mockActivePlaylistPending(): (playlist: PlaylistDetail) => void {
    return mockPendingApiResponse(mockApi.playlist);
  }

  mockActivePlaylistNotFound(): void {
    mockApiResponse(false, mockApi.playlist, undefined, playlistsApiError);
  }

  mockRemoveTrackFromPlaylist(_playlist: PlaylistDetail): void {
    if (!jest.isMockFunction(mockApi.removeTrackFromPlaylist)) {
      Object.assign(mockApi, { removeTrackFromPlaylist: jest.fn() });
    }
    mockApiResponse(
      true,
      mockApi.removeTrackFromPlaylist,
      undefined,
      playlistsApiError,
    );
  }

  private playlistDrawerTracksElement(activePlaylistId: string | null) {
    return (
      <TestProviders
        authInitialState={testAuthenticatedAuthState}
        includeCollectionSync={false}
      >
        <ReleasePlaybackTestTree>
          <PlaylistDrawerProvider
            activePlaylistId={activePlaylistId}
            selectPlaylist={() => {}}
          >
            <PlaylistDrawerTracks />
          </PlaylistDrawerProvider>
        </ReleasePlaybackTestTree>
      </TestProviders>
    );
  }

  renderPlaylistDrawerTracks(): RenderResult {
    return render(this.playlistDrawerTracksElement(null));
  }

  renderPlaylistDrawerTracksWithPlaylist(): RenderResult {
    return render(this.playlistDrawerTracksElement(E2E_PLAYLIST_ID));
  }
}
