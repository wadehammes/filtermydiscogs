import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import {
  e2eTrackPlayButtonLabel,
  e2eTrackPlayButtonLabelB,
  e2eTrackRowTitle,
  e2eTrackRowTitleB,
} from "src/tests/msw/e2eReleaseDetailData";
import {
  E2E_ALBUM_ONE,
  E2E_ALBUM_TWO,
} from "src/tests/msw/e2eSession.constants";
import { E2E_TAG_DESKTOP_ONLY } from "./e2eProjectTags.constants";
import { expect, test } from "./fixtures/msw.fixture";
import { expectE2eNowPlayingShowsPauseControl } from "./helpers/embedTransportSync";
import {
  E2E_WATCHDOG_SKIP_REASON,
  E2E_YOUTUBE_ERROR_SKIP_REASON,
  e2eWatchdogNoSkipWaitMs,
  expectE2eMockEmbedVideoId,
  expectNoPlaybackSkipReason,
  expectPlaybackSkipReasonVisible,
  startE2eAlbumOneTrackPlayback,
} from "./helpers/embedWatchdog";
import { expectE2ePlaybackDockScrubVisible } from "./helpers/playbackDockControls";
import {
  clickAddAlbumToQueue,
  expectNowPlayingTrackTitle,
} from "./helpers/playbackQueue";
import {
  clickE2eNextTrack,
  expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance,
  expectE2eNowPlayingRegionContains,
  expectE2ePlaybackReadyAfterQueueAdvance,
  stubE2eAlbumYoutubeVideoIds,
} from "./helpers/playbackQueueAdvance";
import {
  closeReleaseModal,
  expectReleaseModalShowsE2eTracklist,
  openReleaseModalByTitle,
} from "./helpers/releaseModal";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated playback queue advance (MSW + mock iframe)", () => {
  test.describe.configure({ timeout: 120_000 });

  test("release modal track switch loads the second upload while the modal stays open", async ({
    page,
    network,
  }) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumOneDualTrackDistinctVideos: true,
    });

    await gotoReleasesWorkspace(page);
    await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await page
      .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
      .click();

    await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normal);
    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackRowTitle(E2E_ALBUM_ONE),
      { includeHidden: true },
    );

    await page
      .getByRole("button", {
        name: e2eTrackPlayButtonLabelB(E2E_ALBUM_ONE),
      })
      .click();

    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackRowTitleB(E2E_ALBUM_ONE),
      { includeHidden: true },
    );
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
    await expect(page.getByTestId("fmdReleaseModal")).toBeVisible();
  });

  test("release modal first track play shows dock scrub while the modal stays open", async ({
    page,
    network,
  }) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumOneDualTrackDistinctVideos: true,
    });

    await gotoReleasesWorkspace(page);
    await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await page
      .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
      .click();

    await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
    await expectE2ePlaybackDockScrubVisible(page, { includeHidden: true });
    await expect(page.getByTestId("fmdReleaseModal")).toBeVisible();
  });

  test("after playNext on a dual-track album, dock scrub and elapsed time track the new upload", async ({
    page,
    network,
  }) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumOneDualTrackDistinctVideos: true,
    });

    await gotoReleasesWorkspace(page);
    await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await page
      .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
      .click();
    await closeReleaseModal(page);

    await expectNowPlayingTrackTitle(page, E2E_ALBUM_ONE);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);

    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normal);

    await clickE2eNextTrack(page);

    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackRowTitleB(E2E_ALBUM_ONE),
    );
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
  });

  test("after onError on first dual-track upload, queue advance confirms second upload without watchdog skip", async ({
    page,
    network,
  }) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumOneDualTrackDistinctVideos: true,
      albumOneDualTrackTrackAYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.error,
      albumOneDualTrackTrackBYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    });

    await gotoReleasesWorkspace(page);
    await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await page
      .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
      .click();
    await closeReleaseModal(page);

    await expectPlaybackSkipReasonVisible(page, E2E_YOUTUBE_ERROR_SKIP_REASON);

    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackRowTitleB(E2E_ALBUM_ONE),
    );
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eNowPlayingShowsPauseControl(page);
    await expectNoPlaybackSkipReason(
      page,
      E2E_WATCHDOG_SKIP_REASON,
      e2eWatchdogNoSkipWaitMs(),
    );
  });

  test("queues a dual-track release and playNext loads the next track upload", async ({
    page,
    network,
  }) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumOneDualTrackDistinctVideos: true,
    });

    await gotoReleasesWorkspace(page);
    await clickAddAlbumToQueue(page, E2E_ALBUM_ONE);

    await expectNowPlayingTrackTitle(page, E2E_ALBUM_ONE);
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normal);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);

    await clickE2eNextTrack(page);

    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackRowTitleB(E2E_ALBUM_ONE),
    );
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
  });

  test("playing a track on another release keeps the persistent iframe and loads the new upload", async ({
    page,
    network,
  }) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumOneYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normal,
      albumTwoYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    });

    await startE2eAlbumOneTrackPlayback(page);
    await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normal);

    const iframe = page.getByTestId("fmdPersistentYoutubeIframe");
    await iframe.evaluate((element) => {
      element.setAttribute("data-e2e-persist-iframe", "1");
    });
    const bootstrapSrc = await iframe.getAttribute("src");
    expect(bootstrapSrc).toBeTruthy();

    await openReleaseModalByTitle(page, E2E_ALBUM_TWO);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_TWO);
    await page
      .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_TWO) })
      .click();

    await expectNowPlayingTrackTitle(page, E2E_ALBUM_TWO);
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
    await expect(iframe).toHaveAttribute("data-e2e-persist-iframe", "1");
    expect(await iframe.getAttribute("src")).toBe(bootstrapSrc);
  });

  test("after prefetching the next album upload, playNext clears loading and resyncs dock progress", async ({
    page,
    network,
  }) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumOneYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normal,
      albumTwoYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    });

    await startE2eAlbumOneTrackPlayback(page);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);

    await clickAddAlbumToQueue(page, E2E_ALBUM_TWO);

    await clickE2eNextTrack(page);

    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackRowTitleB(E2E_ALBUM_ONE),
    );
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);

    await clickE2eNextTrack(page);

    await expectNowPlayingTrackTitle(page, E2E_ALBUM_TWO);
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);

    await expectNoPlaybackSkipReason(
      page,
      E2E_WATCHDOG_SKIP_REASON,
      e2eWatchdogNoSkipWaitMs(),
    );
  });

  test("playNext to a same-upload queue row keeps transport and dock controls live", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumOneYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normal,
      albumTwoYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    });

    await gotoReleasesWorkspace(page);
    await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await page
      .getByRole("button", { name: e2eTrackPlayButtonLabelB(E2E_ALBUM_ONE) })
      .click();
    await closeReleaseModal(page);

    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackRowTitleB(E2E_ALBUM_ONE),
    );
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);

    await clickAddAlbumToQueue(page, E2E_ALBUM_TWO);

    await clickE2eNextTrack(page);

    await expectNowPlayingTrackTitle(page, E2E_ALBUM_TWO);
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2ePlaybackReadyAfterQueueAdvance(page);

    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackRowTitle(E2E_ALBUM_TWO),
    );

    await expectNoPlaybackSkipReason(
      page,
      E2E_WATCHDOG_SKIP_REASON,
      e2eWatchdogNoSkipWaitMs(),
    );
  });
});
