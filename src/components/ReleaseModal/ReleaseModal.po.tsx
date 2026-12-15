import { useLayoutEffect, useRef } from "react";
import { api } from "src/api/urls";
import { PlaybackPageShellProvider } from "src/components/PlaybackPageShell/PlaybackPageShell.context";
import { usePlaybackPageShellMountSetters } from "src/components/PlaybackPageShell/usePlaybackPageShellContext.hook";
import { ReleaseMiniPlayer } from "src/components/ReleaseMiniPlayer/ReleaseMiniPlayer.component";
import { ReleasePlaybackProvider } from "src/context/releasePlayback.context";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { discogsCollectionFieldsResponseFactory } from "src/tests/factories/DiscogsCollectionFieldsResponse.factory";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { userPreferencesFactory } from "src/tests/factories/UserPreferences.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { setupDefaultCrateApiMocks } from "src/tests/mocks/setupDefaultCrateApiMocks";
import { setupFetchDiscogsReleaseMock } from "src/tests/mocks/setupFetchDiscogsReleaseMock";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import type { DiscogsRelease } from "src/types";
import { markPlaybackVideoIntroSeen } from "src/utils/playbackVideoIntroStorage";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";
import { ReleaseModal } from "./ReleaseModal.component";

jest.mock("src/api/urls");
jest.mock("src/utils/postYoutubePlayerCommand");
jest.mock("src/analytics/analytics", () => ({
  trackEvent: jest.fn(),
}));

export const mockFiltersDispatch = jest.fn();
export const mockAllReleases: DiscogsRelease[] = [];
export const mockCollectionLoadState = {
  isLoading: false,
  isError: false,
  queryError: null,
  hasNextPage: false,
  isFetchingNextPage: false,
};

jest.mock("src/hooks/useFilterAtoms.hook", () => ({
  useFiltersDispatch: () => mockFiltersDispatch,
  useAllReleases: () => mockAllReleases,
  useSelectedFormats: () => [],
  useSelectedStyles: () => [],
}));

jest.mock("src/hooks/useCollectionData.hook", () => {
  const actual = jest.requireActual<
    typeof import("src/hooks/useCollectionData.hook")
  >("src/hooks/useCollectionData.hook");

  return {
    ...actual,
    useCollectionLoadState: () => mockCollectionLoadState,
  };
});

jest.mock("src/hooks/usePillClickHandler.hook", () => ({
  usePillClickHandler: () => jest.fn(),
}));

export const mockUseMediaQuery = jest.fn((_query: string) => false);

jest.mock("src/hooks/useMediaQuery.hook", () => ({
  useMediaQuery: (query: string) => mockUseMediaQuery(query),
}));

jest.mock("src/hooks/usePaintDeferredMount.hook", () => ({
  usePaintDeferredMount: (ready: boolean) => ready,
}));

const PlaybackOverlayPortalMarker = () => {
  const portalRef = useRef<HTMLDivElement>(null);
  const { setOverlayPortalElement } = usePlaybackPageShellMountSetters();

  useLayoutEffect(() => {
    setOverlayPortalElement(portalRef.current);

    return () => {
      setOverlayPortalElement(null);
    };
  }, [setOverlayPortalElement]);

  return (
    <div data-playback-overlay-portal data-testid="fmdPlaybackOverlayPortal">
      <div ref={portalRef} />
    </div>
  );
};

const mockApi = jest.mocked(api);
const apiError = new Error("API request failed");
const RELEASE_ID = 249504;
export const RELEASE_MODAL_INSTANCE_ID = "instance-249504";

const defaultReleaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
  id: RELEASE_ID,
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

export type ReleaseModalRenderProps = {
  isOpen?: boolean;
  release?: DiscogsRelease | null;
  onClose?: () => void;
  onReleaseClick?: (instanceId: string) => void;
  aboveBottomDrawer?: boolean;
  aboveCollectionCommandPalette?: boolean;
};

export class ReleaseModalPageObject extends BasePageObject {
  public testId = "fmdReleaseModal";
  public mockApi = mockApi;
  public defaultRelease = releaseFactory.withDisplayDefaults({
    instance_id: RELEASE_MODAL_INSTANCE_ID,
    basic_information: {
      id: RELEASE_ID,
      title: "Never Gonna Give You Up",
      resource_url: `https://api.discogs.com/releases/${RELEASE_ID}`,
    },
  });
  public onClose = jest.fn();

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    this.setupMocks();
  }

  setupMocks() {
    jest.clearAllMocks();
    mockFiltersDispatch.mockReset();
    mockAllReleases.length = 0;
    mockCollectionLoadState.isLoading = false;
    mockCollectionLoadState.hasNextPage = false;
    mockCollectionLoadState.isFetchingNextPage = false;
    mockUseMediaQuery.mockReset();
    mockUseMediaQuery.mockReturnValue(false);

    setupDefaultCrateApiMocks(mockApi);
    mockApiResponse(
      true,
      mockApi.collectionFields,
      discogsCollectionFieldsResponseFactory.forReleaseNotes(),
      apiError,
    );
    markPlaybackVideoIntroSeen();
    setupFetchDiscogsReleaseMock(mockApi, defaultReleaseDetail);
    mockApiResponse(
      true,
      mockApi.userPreferences,
      userPreferencesFactory.defaultsApiResponse(),
      apiError,
    );
  }

  mockAllReleases(releases: DiscogsRelease[]) {
    mockAllReleases.length = 0;
    mockAllReleases.push(...releases);
  }

  mockReleaseDetailWithoutMatchedVideos() {
    setupFetchDiscogsReleaseMock(
      mockApi,
      discogsReleaseJsonFactory.withTracklistAndVideos({
        id: RELEASE_ID,
        videos: [],
      }),
    );
  }

  private releaseModalElement(
    overrides: ReleaseModalRenderProps = {},
    options: { includeMiniPlayer?: boolean } = {},
  ) {
    const {
      isOpen = true,
      release = this.defaultRelease,
      onClose,
      ...rest
    } = overrides;

    const modal = (
      <ReleaseModal
        isOpen={isOpen}
        release={release}
        onClose={onClose ?? this.onClose}
        {...rest}
      />
    );

    return (
      <ReleasePlaybackProvider>
        {options.includeMiniPlayer ? (
          <>
            {modal}
            <ReleaseMiniPlayer />
          </>
        ) : (
          modal
        )}
      </ReleasePlaybackProvider>
    );
  }

  renderReleaseModal(overrides: ReleaseModalRenderProps = {}): RenderResult {
    return render(this.releaseModalElement(overrides), {
      authInitialState: testAuthenticatedAuthState,
      includeCollectionSync: false,
    });
  }

  rerenderReleaseModal(
    view: RenderResult,
    overrides: ReleaseModalRenderProps = {},
  ): void {
    view.rerender(this.releaseModalElement(overrides));
  }

  renderReleaseModalInPlaybackShell(
    overrides: ReleaseModalRenderProps = {},
  ): RenderResult {
    return render(
      <PlaybackPageShellProvider scrollElement={null}>
        <PlaybackOverlayPortalMarker />
        {this.releaseModalElement(overrides)}
      </PlaybackPageShellProvider>,
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );
  }

  renderReleaseModalWithMiniPlayer(
    overrides: ReleaseModalRenderProps = {},
  ): RenderResult {
    return render(
      this.releaseModalElement(overrides, { includeMiniPlayer: true }),
      {
        authInitialState: testAuthenticatedAuthState,
        includeCollectionSync: false,
      },
    );
  }
}
