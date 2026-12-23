import type { Page } from "@playwright/test";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import {
  E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID,
  E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID,
} from "src/tests/msw/e2ePlaylist.constants";
import {
  e2eTrackTitle,
  e2eTrackTitleB,
} from "src/tests/msw/e2eReleaseDetailData";
import { createE2eDelayedReleaseByIdHandler } from "src/tests/msw/e2eReleaseHandlers";
import {
  E2E_ALBUM_ONE,
  E2E_ALBUM_THREE,
  E2E_ALBUM_TWO,
  E2E_DISCOGS_RELEASE_ID_THREE,
} from "src/tests/msw/e2eSession.constants";
import { E2E_TAG_DESKTOP_ONLY } from "./e2eProjectTags.constants";
import { expect, test } from "./fixtures/msw.fixture";
import { expectE2eNowPlayingShowsPauseControl } from "./helpers/embedTransportSync";
import {
  expectE2eMockEmbedVideoId,
  expectE2ePersistentEmbedSrcMatches,
} from "./helpers/embedWatchdog";
import { skipE2ePlaybackDockForward } from "./helpers/playbackDockControls";
import {
  expectQueueTrackOrder,
  openPlaybackQueueDrawer,
} from "./helpers/playbackQueue";
import {
  clickE2eNextTrack,
  expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance,
  expectE2eNowPlayingRegionContains,
  expectE2ePlaybackReadyAfterQueueAdvance,
  stubE2eAlbumYoutubeVideoIds,
} from "./helpers/playbackQueueAdvance";
import {
  openDesktopPlaylistDrawer,
  playE2ePlaylistFromDrawerFooter,
  playE2ePlaylistTrackFromRowByAlbum,
  queueE2ePlaylistFromDrawerFooter,
  selectE2eMultiTrackPlaylistInDrawer,
  selectE2eSameAlbumPlaylistInDrawer,
} from "./helpers/playlistDrawer";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated multi-track playlist playback (MSW + mock iframe)", () => {
  test.describe.configure({ timeout: 90_000 });

  const openE2eMultiPlaylistDrawer = async (page: Page) => {
    await gotoReleasesWorkspace(page);
    await openDesktopPlaylistDrawer(page);
    await selectE2eMultiTrackPlaylistInDrawer(page);
  };

  const stubMultiAlbumDiscogsEmbeds = (
    network: Parameters<typeof stubE2eAlbumYoutubeVideoIds>[0],
  ) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumOneYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normal,
      albumTwoYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normal,
    });
  };

  test("plays a user-set saved youtube_id from the row instead of Discogs embed", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    stubMultiAlbumDiscogsEmbeds(network);
    await openE2eMultiPlaylistDrawer(page);
    await playE2ePlaylistTrackFromRowByAlbum(page, E2E_ALBUM_TWO);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePersistentEmbedSrcMatches(
      page,
      new RegExp(E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID),
    );
    await expect(
      page.getByTestId("fmdPersistentYoutubeIframe"),
    ).not.toHaveAttribute("src", new RegExp(E2E_EMBED_MOCK_VIDEO_IDS.normal));
  });

  test("queues multi-track playlist in order from the footer and resolves the first embed", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    stubMultiAlbumDiscogsEmbeds(network);
    await openE2eMultiPlaylistDrawer(page);
    await queueE2ePlaylistFromDrawerFooter(page);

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
    await expect(
      page.getByRole("button", { name: "Open playback queue, 2 tracks" }),
    ).toBeVisible({ timeout: 30_000 });
    await openPlaybackQueueDrawer(page, 2);
    await expectQueueTrackOrder(page, [
      e2eTrackTitle(E2E_ALBUM_TWO),
      e2eTrackTitle(E2E_ALBUM_THREE),
    ]);
  });

  test("advances from footer play to a user-set track on next", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    stubMultiAlbumDiscogsEmbeds(network);
    await openE2eMultiPlaylistDrawer(page);
    await playE2ePlaylistFromDrawerFooter(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePersistentEmbedSrcMatches(
      page,
      new RegExp(E2E_EMBED_MOCK_VIDEO_IDS.normal),
    );
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
    await skipE2ePlaybackDockForward(page);

    await clickE2eNextTrack(page);
    await expectE2eNowPlayingRegionContains(page, e2eTrackTitle(E2E_ALBUM_TWO));
    await expectE2eMockEmbedVideoId(
      page,
      E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID,
    );
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
  });

  test("after refresh, play all then two next keeps dock scrub on the third track", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    stubMultiAlbumDiscogsEmbeds(network);
    await openE2eMultiPlaylistDrawer(page);
    await page.reload();
    await openE2eMultiPlaylistDrawer(page);
    await playE2ePlaylistFromDrawerFooter(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2eNowPlayingRegionContains(page, e2eTrackTitle(E2E_ALBUM_ONE));
    await expectE2ePlaybackReadyAfterQueueAdvance(page);

    await clickE2eNextTrack(page);
    await expectE2eNowPlayingRegionContains(page, e2eTrackTitle(E2E_ALBUM_TWO));
    await expectE2ePlaybackReadyAfterQueueAdvance(page);

    await clickE2eNextTrack(page);
    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackTitle(E2E_ALBUM_THREE),
    );
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
  });

  test("queues two tracks from the same album and plays each row's Discogs embed", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumOneDualTrackDistinctVideos: true,
    });
    await gotoReleasesWorkspace(page);
    await openDesktopPlaylistDrawer(page);
    await selectE2eSameAlbumPlaylistInDrawer(page);
    await queueE2ePlaylistFromDrawerFooter(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2eNowPlayingRegionContains(page, e2eTrackTitle(E2E_ALBUM_ONE));
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normal);
    await expect(
      page.getByRole("button", { name: "Open playback queue, 1 tracks" }),
    ).toBeVisible({ timeout: 30_000 });
    await openPlaybackQueueDrawer(page, 1);
    await expectQueueTrackOrder(page, [e2eTrackTitleB(E2E_ALBUM_ONE)]);

    await clickE2eNextTrack(page);
    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackTitleB(E2E_ALBUM_ONE),
    );
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
  });

  test("after Next while upcoming Discogs enrich is delayed, does not restore the skipped playlist row", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    stubMultiAlbumDiscogsEmbeds(network);
    network.use(
      createE2eDelayedReleaseByIdHandler({
        delayMs: 4_000,
        delayedReleaseIds: new Set([String(E2E_DISCOGS_RELEASE_ID_THREE)]),
      }),
    );
    await openE2eMultiPlaylistDrawer(page);
    const albumThreeDetail = page.waitForResponse(
      (response) =>
        response
          .url()
          .includes(`/api/release/${E2E_DISCOGS_RELEASE_ID_THREE}`) &&
        response.ok(),
      { timeout: 15_000 },
    );
    await playE2ePlaylistFromDrawerFooter(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2eNowPlayingRegionContains(page, e2eTrackTitle(E2E_ALBUM_ONE));
    await clickE2eNextTrack(page);
    await expectE2eNowPlayingRegionContains(page, e2eTrackTitle(E2E_ALBUM_TWO));
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await albumThreeDetail;

    await expect(
      page.getByRole("button", { name: "Open playback queue, 1 tracks" }),
    ).toBeVisible({ timeout: 30_000 });
    await openPlaybackQueueDrawer(page, 1);
    await expectQueueTrackOrder(page, [e2eTrackTitle(E2E_ALBUM_THREE)]);
  });
});
