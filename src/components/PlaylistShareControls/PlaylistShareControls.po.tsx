import type { QueryClient } from "@tanstack/react-query";
import type { RenderResult } from "@testing-library/react";
import { api } from "src/api/urls";
import { PlaylistDrawerProvider } from "src/components/PlaylistDrawer/PlaylistDrawer.context";
import { PlaylistShareControls } from "src/components/PlaylistShareControls/PlaylistShareControls.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import {
  mockApiResponse,
  mockPendingApiResponse,
} from "src/tests/mocks/mockApiResponse";
import { setupDefaultCrateApiMocks } from "src/tests/mocks/setupDefaultCrateApiMocks";
import { ReleasePlaybackTestTree } from "src/tests/utils/releasePlaybackTestTree";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import type { PlaylistDetail } from "src/types/playlist.types";
import type { SupportProjectToastApiFields } from "src/types/supportProjectToastApi.types";
import { render } from "test-utils";

jest.mock("src/api/urls");

const activePlaylistId = "11111111-2222-3333-4444-555555555555";
const mockApi = jest.mocked(api);
const playlistsApiError = new Error("Playlists API request failed");

export class PlaylistShareControlsPageObject extends BasePageObject {
  public testId = "fmdPlaylistShareControls";

  public mockApi = mockApi;

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    this.setupMocks();
  }

  setupMocks(): void {
    jest.clearAllMocks();
    setupDefaultCrateApiMocks(mockApi);
    if (!jest.isMockFunction(mockApi.updatePlaylist)) {
      Object.assign(mockApi, { updatePlaylist: jest.fn() });
    }
    mockApiResponse(true, mockApi.playlists, [], playlistsApiError);
  }

  mockUpdatePlaylistResponse(
    playlist: PlaylistDetail,
    toastFields: SupportProjectToastApiFields = {
      showSupportProjectToast: false,
    },
  ) {
    mockApiResponse(
      true,
      mockApi.updatePlaylist,
      {
        playlist,
        ...toastFields,
      },
      playlistsApiError,
    );
  }

  mockActivePlaylist(
    playlist = playlistDetailFactory.build({
      id: activePlaylistId,
      private: true,
    }),
  ) {
    mockApiResponse(true, mockApi.playlist, playlist, playlistsApiError);
    return playlist;
  }

  mockActivePlaylistPending() {
    mockPendingApiResponse(mockApi.playlist);
  }

  private playlistShareControlsElement(queryClient?: QueryClient) {
    return (
      <TestProviders
        authInitialState={testAuthenticatedAuthState}
        includeCollectionSync={false}
        {...(queryClient !== undefined ? { queryClient } : {})}
      >
        <ReleasePlaybackTestTree>
          <PlaylistDrawerProvider
            activePlaylistId={activePlaylistId}
            selectPlaylist={() => {}}
          >
            <PlaylistShareControls />
          </PlaylistDrawerProvider>
        </ReleasePlaybackTestTree>
      </TestProviders>
    );
  }

  renderPlaylistShareControls(options?: {
    queryClient?: QueryClient;
  }): RenderResult {
    return render(this.playlistShareControlsElement(options?.queryClient));
  }
}
