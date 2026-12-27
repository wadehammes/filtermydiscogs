import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { E2E_TAG_MOBILE_ONLY } from "./e2eProjectTags.constants";
import { test } from "./fixtures/msw.fixture";
import { expectE2eNowPlayingShowsPauseControl } from "./helpers/embedTransportSync";
import {
  playE2eAlbumOneTrackFromCollection,
  stubE2eReleaseDetailWithYoutubeVideoId,
} from "./helpers/embedWatchdog";
import {
  expectE2ePlaybackDockBelowCollectionToolbar,
  expectE2ePlaybackDockPinnedToViewportBottom,
} from "./helpers/playbackDockLayout";
import { expectDefaultE2eCollectionSummary } from "./helpers/releasesCollection";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated collection playback dock layout (MSW)", () => {
  test("mobile grid keeps the dock below the collection toolbar and viewport bottom", {
    tag: E2E_TAG_MOBILE_ONLY,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await gotoReleasesWorkspace(page);
    await expectDefaultE2eCollectionSummary(page);
    await playE2eAlbumOneTrackFromCollection(page);
    await expectE2eNowPlayingShowsPauseControl(page);

    await expectE2ePlaybackDockBelowCollectionToolbar(page);
    await expectE2ePlaybackDockPinnedToViewportBottom(page);
  });
});
