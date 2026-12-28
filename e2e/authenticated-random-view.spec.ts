import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { E2E_COLLECTION_RELEASE_COUNT } from "src/tests/msw/e2eSession.constants";
import {
  E2E_TAG_DESKTOP_ONLY,
  E2E_TAG_MOBILE_ONLY,
} from "./e2eProjectTags.constants";
import { expect, test } from "./fixtures/msw.fixture";
import { e2eReleaseCards } from "./helpers/authenticatedExpectations";
import { expectE2eNowPlayingShowsPauseControl } from "./helpers/embedTransportSync";
import {
  playE2eAlbumOneTrackFromCollection,
  stubE2eReleaseDetailWithYoutubeVideoId,
} from "./helpers/embedWatchdog";
import {
  expectE2ePlaybackDockBelowCollectionToolbar,
  expectE2ePlaybackDockPinnedToViewportBottom,
} from "./helpers/playbackDockLayout";
import {
  exitRandomView,
  expectCollectionToolbarHidden,
  expectCollectionToolbarVisible,
  expectDefaultE2eCollectionSummary,
  expectRandomViewShowsSingleRelease,
  switchToRandomView,
} from "./helpers/releasesCollection";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated random collection view (MSW)", () => {
  test("desktop random view shows one release then exits back to the grid", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await expectDefaultE2eCollectionSummary(page);
    await switchToRandomView(page);
    await expectRandomViewShowsSingleRelease(page);
    await expectCollectionToolbarVisible(page);
    await expect(
      page.getByRole("button", { name: "Random", exact: true }),
    ).toBeVisible();

    await exitRandomView(page);
    await expect(e2eReleaseCards(page)).toHaveCount(
      E2E_COLLECTION_RELEASE_COUNT,
    );
    await expectDefaultE2eCollectionSummary(page);
  });

  test("mobile random view keeps the playback dock fixed to the viewport bottom", {
    tag: E2E_TAG_MOBILE_ONLY,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await gotoReleasesWorkspace(page);
    await playE2eAlbumOneTrackFromCollection(page);
    await expectE2eNowPlayingShowsPauseControl(page);

    await switchToRandomView(page);
    await expectRandomViewShowsSingleRelease(page);
    await expectCollectionToolbarHidden(page);
    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePlaybackDockPinnedToViewportBottom(page);
  });

  test("mobile toggling random off keeps the fixed dock at the viewport bottom", {
    tag: E2E_TAG_MOBILE_ONLY,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await gotoReleasesWorkspace(page);
    await playE2eAlbumOneTrackFromCollection(page);
    await expectE2eNowPlayingShowsPauseControl(page);

    await switchToRandomView(page);
    await expectRandomViewShowsSingleRelease(page);
    await expectCollectionToolbarHidden(page);
    await expectE2ePlaybackDockPinnedToViewportBottom(page);

    await exitRandomView(page);
    await expectDefaultE2eCollectionSummary(page);
    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePlaybackDockBelowCollectionToolbar(page);
    await expectE2ePlaybackDockPinnedToViewportBottom(page);
  });
});
