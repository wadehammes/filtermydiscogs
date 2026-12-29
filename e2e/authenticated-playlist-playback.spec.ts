import type { Page } from "@playwright/test";
import { NOW_PLAYING_REGION_LABEL } from "src/constants/accessibilityLabels.constants";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import {
  E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID,
  E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID,
} from "src/tests/msw/e2ePlaylist.constants";
import { e2eTrackTitle } from "src/tests/msw/e2eReleaseDetailData";
import {
  E2E_ALBUM_ONE,
  E2E_ALBUM_TWO,
} from "src/tests/msw/e2eSession.constants";
import { E2E_TAG_DESKTOP_ONLY } from "./e2eProjectTags.constants";
import { expect, test } from "./fixtures/msw.fixture";
import { waitPastE2eDelayedAlbumOneEnrichStub } from "./helpers/e2eWallClockWaits";
import { expectE2eNowPlayingShowsPauseControl } from "./helpers/embedTransportSync";
import {
  expectE2ePersistentEmbedSrcMatches,
  stubE2eReleaseDetailWithYoutubeVideoId,
} from "./helpers/embedWatchdog";
import {
  expectE2ePlaybackDockElapsedTime,
  expectE2ePlaybackDockElapsedTimeEventuallyAtLeast,
} from "./helpers/playbackDockControls";
import { stubE2eDelayedAlbumOneReleaseDetail } from "./helpers/playbackQueue";
import { expectE2eNowPlayingRegionContains } from "./helpers/playbackQueueAdvance";
import {
  openDesktopPlaylistDrawer,
  playE2ePlaylistFromDrawerFooter,
  playE2ePlaylistTrackFromRow,
  playE2ePlaylistTrackFromRowByAlbum,
  playE2ePlaylistUnplayableTrackFromRow,
  selectE2eMultiTrackPlaylistInDrawer,
  selectE2ePlaylistInDrawer,
  selectE2eSkipForwardPlaylistInDrawer,
} from "./helpers/playlistDrawer";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated playlist playback (MSW + mock iframe)", () => {
  test.describe.configure({ timeout: 30_000 });

  const openE2ePlaylistDrawer = async (page: Page) => {
    await gotoReleasesWorkspace(page);
    await openDesktopPlaylistDrawer(page);
    await selectE2ePlaylistInDrawer(page);
  };

  test("plays from the row when the track has a stale saved youtube_id but is in collection", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await openE2ePlaylistDrawer(page);
    await playE2ePlaylistTrackFromRow(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePersistentEmbedSrcMatches(
      page,
      new RegExp(E2E_EMBED_MOCK_VIDEO_IDS.normal),
    );
    await expect(
      page.getByTestId("fmdPersistentYoutubeIframe"),
    ).not.toHaveAttribute(
      "src",
      new RegExp(E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID),
    );
    await expectE2ePlaybackDockElapsedTime(page, "0:01");
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:02");
  });

  test("plays from the footer when the track has a stale saved youtube_id but is in collection", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await openE2ePlaylistDrawer(page);
    await playE2ePlaylistFromDrawerFooter(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePersistentEmbedSrcMatches(
      page,
      new RegExp(E2E_EMBED_MOCK_VIDEO_IDS.normal),
    );
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:02");
  });

  test("keeps the later playlist row playing when an earlier row's Discogs fetch finishes last", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    stubE2eDelayedAlbumOneReleaseDetail(
      network,
      2_500,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await gotoReleasesWorkspace(page);
    await openDesktopPlaylistDrawer(page);
    await selectE2eMultiTrackPlaylistInDrawer(page);
    await playE2ePlaylistTrackFromRowByAlbum(page, E2E_ALBUM_ONE);
    await playE2ePlaylistTrackFromRowByAlbum(page, E2E_ALBUM_TWO);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2eNowPlayingRegionContains(page, e2eTrackTitle(E2E_ALBUM_TWO));
    await expectE2ePersistentEmbedSrcMatches(
      page,
      new RegExp(E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID),
    );

    await waitPastE2eDelayedAlbumOneEnrichStub(page);

    await expectE2eNowPlayingRegionContains(page, e2eTrackTitle(E2E_ALBUM_TWO));
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).not.toContainText(e2eTrackTitle(E2E_ALBUM_ONE));
    await expectE2ePersistentEmbedSrcMatches(
      page,
      new RegExp(E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID),
    );
  });

  test("when the clicked playlist row is unplayable, starts the next playable row", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await openDesktopPlaylistDrawer(page);
    await selectE2eSkipForwardPlaylistInDrawer(page);
    await playE2ePlaylistUnplayableTrackFromRow(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2eNowPlayingRegionContains(page, e2eTrackTitle(E2E_ALBUM_TWO));
    await expectE2ePersistentEmbedSrcMatches(
      page,
      new RegExp(E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID),
    );
  });
});
