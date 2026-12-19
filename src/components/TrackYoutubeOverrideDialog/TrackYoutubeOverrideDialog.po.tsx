import { api } from "src/api/urls";
import {
  TrackYoutubeOverrideDialog,
  type TrackYoutubeOverrideTarget,
} from "src/components/TrackYoutubeOverrideDialog/TrackYoutubeOverrideDialog.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";

jest.mock("src/api/urls", () => ({
  api: {
    discogsRelease: jest.fn(),
    fetchYoutubeOembed: jest.fn(),
    saveTrackYoutubeOverride: jest.fn(),
  },
}));

const mockApi = jest.mocked(api);
const apiError = new Error("save failed");

export type TrackYoutubeOverrideDialogRenderProps = {
  open?: boolean;
  target: TrackYoutubeOverrideTarget;
  onClose?: () => void;
  onSaved?: (youtubeVideoId: string | null) => void;
  aboveWorkspaceOverlay?: boolean;
  aboveBottomDrawer?: boolean;
};

export class TrackYoutubeOverrideDialogPageObject extends BasePageObject {
  public testId = "fmdTrackYoutubeOverrideDialog";
  public mockDiscogsRelease = mockApi.discogsRelease;
  public mockFetchYoutubeOembed = mockApi.fetchYoutubeOembed;
  public mockSaveTrackYoutubeOverride = mockApi.saveTrackYoutubeOverride;

  mockDiscogsReleaseWithoutTrackMatch(): void {
    mockApiResponse(
      true,
      this.mockDiscogsRelease,
      discogsReleaseJsonFactory.withTracklistAndVideos({
        id: 249504,
        tracklist: [
          discogsTrackFactory.build({
            position: "A2",
            title: "Second",
            type_: "track",
          }),
        ],
        videos: [
          discogsVideoFactory.youtube({
            title: "Other track",
            uri: "https://www.youtube.com/watch?v=othertrack1",
          }),
        ],
      }),
      apiError,
    );
  }

  static discogsReleaseDetailWithA2Match(): DiscogsReleaseDetail {
    return discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 249504,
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
          title: "Second",
          uri: "https://www.youtube.com/watch?v=discogsA2vid",
        }),
      ],
    });
  }

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    this.setupMocks();
  }

  setupMocks(): void {
    jest.clearAllMocks();
    mockApiResponse(
      true,
      this.mockDiscogsRelease,
      TrackYoutubeOverrideDialogPageObject.discogsReleaseDetailWithA2Match(),
      apiError,
    );
    mockApiResponse(
      true,
      this.mockSaveTrackYoutubeOverride,
      { ok: true },
      apiError,
    );
    mockApiResponse(
      true,
      this.mockFetchYoutubeOembed,
      {
        title: "Never Gonna Give You Up",
        authorName: "Rick Astley",
      },
      apiError,
    );
  }

  renderTrackYoutubeOverrideDialog(
    overrides: TrackYoutubeOverrideDialogRenderProps,
  ): RenderResult {
    const {
      open = true,
      onClose = () => undefined,
      onSaved,
      target,
      aboveWorkspaceOverlay,
      aboveBottomDrawer,
    } = overrides;

    return render(
      <TrackYoutubeOverrideDialog
        open={open}
        target={target}
        onClose={onClose}
        {...(onSaved ? { onSaved } : {})}
        {...(aboveWorkspaceOverlay ? { aboveWorkspaceOverlay } : {})}
        {...(aboveBottomDrawer ? { aboveBottomDrawer } : {})}
      />,
    );
  }
}
