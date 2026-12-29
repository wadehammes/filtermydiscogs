import { NOW_PLAYING_REGION_LABEL } from "src/constants/accessibilityLabels.constants";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { buildWhatsNewLastSeenStorageKey } from "src/constants/storageKeys";
import { WHATS_NEW_LATEST_VERSION } from "src/constants/whatsNew.constants";
import { authStatusFactory } from "src/tests/factories/AuthStatus.factory";
import { E2E_SERVER_LATEST_BUILD_VERSION } from "src/tests/msw/e2eBuildVersion.constants";
import {
  e2eTrackPlayButtonLabel,
  e2eTrackPlayButtonLabelB,
  e2eTrackRowTitleB,
} from "src/tests/msw/e2eReleaseDetailData";
import { E2E_ALBUM_ONE } from "src/tests/msw/e2eSession.constants";
import { createDefaultBuildVersionApiHandlers } from "src/tests/msw/handlers/buildVersion";
import { E2E_TAG_FULL_SUITE } from "./e2eProjectTags.constants";
import { expect, test } from "./fixtures/msw.fixture";
import { expectE2eCollectionLoaded } from "./helpers/authenticatedExpectations";
import {
  dismissPostDeployOverlays,
  expectDeploymentUpdateToast,
  refreshFromDeploymentUpdateToast,
} from "./helpers/deploymentUpdateToast";
import {
  waitE2eEmbedTrackSwitchPauseGrace,
  waitE2eEmbedWatchdogGraceWithModalOpenAfterPlay,
} from "./helpers/e2eWallClockWaits";
import { expectE2eNowPlayingShowsPauseControl } from "./helpers/embedTransportSync";
import {
  E2E_EMBED_DISABLED_SKIP_REASON,
  E2E_WATCHDOG_SKIP_REASON,
  E2E_YOUTUBE_ERROR_SKIP_REASON,
  e2eWatchdogDelayedNoSkipWaitMs,
  e2eWatchdogNoSkipWaitMs,
  expectE2eMockEmbedVideoId,
  expectE2ePersistentEmbedSrcMatches,
  expectNoPlaybackSkipReason,
  expectPlaybackSkipReasonVisible,
  playE2eAlbumOneTrackFromCollection,
  startE2eAlbumOneTrackPlayback,
  stubE2eAlbumOneDualTrackPlayingStateOnly,
  stubE2eDelayedAlbumOneReleaseDetail,
  stubE2eReleaseDetailWithYoutubeVideoId,
} from "./helpers/embedWatchdog";
import {
  expectE2ePlaybackDockDigControlsVisible,
  expectE2ePlaybackDockElapsedTime,
  expectE2ePlaybackDockElapsedTimeEventuallyAtLeast,
} from "./helpers/playbackDockControls";
import { expectE2eNowPlayingRegionContains } from "./helpers/playbackQueueAdvance";
import {
  closeReleaseModal,
  expectReleaseModalShowsE2eTracklist,
  openReleaseModalByTitle,
} from "./helpers/releaseModal";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated embed watchdog harness (MSW + mock iframe)", () => {
  test.describe.configure({ timeout: 90_000 });
  test("normal mock confirms playback without watchdog skip", {
    tag: E2E_TAG_FULL_SUITE,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await startE2eAlbumOneTrackPlayback(page);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toBeVisible({ timeout: 15_000 });

    await expectNoPlaybackSkipReason(
      page,
      E2E_WATCHDOG_SKIP_REASON,
      e2eWatchdogNoSkipWaitMs(),
    );

    await expectE2eNowPlayingShowsPauseControl(page);
  });

  test("silent mock wires mode=silent on the persistent embed iframe", async ({
    page,
    network,
  }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.silent,
    );
    await startE2eAlbumOneTrackPlayback(page);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toBeVisible({ timeout: 15_000 });

    await expectE2ePersistentEmbedSrcMatches(page, /mode=silent/);
  });

  test("silent mock matches watchdog unavailable skip after embed load", async ({
    page,
    network,
  }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.silent,
    );
    await startE2eAlbumOneTrackPlayback(page);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toBeVisible({ timeout: 15_000 });

    await expectE2ePersistentEmbedSrcMatches(page, /mode=silent/);

    await expectPlaybackSkipReasonVisible(page, E2E_WATCHDOG_SKIP_REASON);
  });

  test("error mock skips via YouTube onError without waiting for watchdog", async ({
    page,
    network,
  }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.error,
    );
    await startE2eAlbumOneTrackPlayback(page);

    await expectPlaybackSkipReasonVisible(page, E2E_YOUTUBE_ERROR_SKIP_REASON);
  });

  test("delayed mock confirms after watchdog window when delay exceeds threshold", {
    tag: E2E_TAG_FULL_SUITE,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.delayed,
    );
    await startE2eAlbumOneTrackPlayback(page);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toBeVisible({ timeout: 15_000 });

    await expectNoPlaybackSkipReason(
      page,
      E2E_WATCHDOG_SKIP_REASON,
      e2eWatchdogDelayedNoSkipWaitMs(),
    );

    await expectE2eNowPlayingShowsPauseControl(page);
  });

  test("playingStateOnly mock: release modal track switch without closing confirms without watchdog skip", {
    tag: E2E_TAG_FULL_SUITE,
  }, async ({ page, network }) => {
    stubE2eAlbumOneDualTrackPlayingStateOnly(network);
    await gotoReleasesWorkspace(page);
    await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await page
      .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
      .click();

    await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
    await expectE2eMockEmbedVideoId(
      page,
      E2E_EMBED_MOCK_VIDEO_IDS.playingStateOnly,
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
    await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
    await expectE2eMockEmbedVideoId(
      page,
      E2E_EMBED_MOCK_VIDEO_IDS.playingStateOnlyAlt,
    );

    await expectNoPlaybackSkipReason(
      page,
      E2E_WATCHDOG_SKIP_REASON,
      e2eWatchdogNoSkipWaitMs(),
    );
  });

  test("normal mock: release modal play advances dock elapsed while modal stays open", {
    tag: E2E_TAG_FULL_SUITE,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await gotoReleasesWorkspace(page);
    await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await page
      .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
      .click();

    await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:01", {
      includeHidden: true,
    });
    await expect(page.getByTestId("fmdReleaseModal")).toBeVisible();
  });

  test("playingStateOnly mock: release modal tracklist play confirms without watchdog skip", {
    tag: E2E_TAG_FULL_SUITE,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.playingStateOnly,
    );
    await startE2eAlbumOneTrackPlayback(page);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toBeVisible({ timeout: 20_000 });

    await expectE2eNowPlayingShowsPauseControl(page);

    await expectNoPlaybackSkipReason(
      page,
      E2E_WATCHDOG_SKIP_REASON,
      e2eWatchdogNoSkipWaitMs(),
    );
  });

  test("playingStateOnly mock: release modal open after play then close confirms without watchdog skip", {
    tag: E2E_TAG_FULL_SUITE,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.playingStateOnly,
    );
    await gotoReleasesWorkspace(page);
    await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await page
      .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
      .click();

    await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
    await expect(page.getByTestId("fmdReleaseModal")).toBeVisible();
    await waitE2eEmbedWatchdogGraceWithModalOpenAfterPlay(page);

    await closeReleaseModal(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectNoPlaybackSkipReason(
      page,
      E2E_WATCHDOG_SKIP_REASON,
      e2eWatchdogNoSkipWaitMs(),
    );
  });

  test("playingStateOnly mock: release modal browse then track switch and close without watchdog skip", {
    tag: E2E_TAG_FULL_SUITE,
  }, async ({ page, network }) => {
    stubE2eAlbumOneDualTrackPlayingStateOnly(network);
    await gotoReleasesWorkspace(page);
    await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await page
      .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
      .click();

    await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
    await waitE2eEmbedTrackSwitchPauseGrace(page);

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
    await closeReleaseModal(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectNoPlaybackSkipReason(
      page,
      E2E_WATCHDOG_SKIP_REASON,
      e2eWatchdogNoSkipWaitMs(),
    );
  });

  test.describe("playingStateOnly release modal dock progress", () => {
    test.describe.configure({ timeout: 120_000 });

    test("playingStateOnly: release modal play advances dock elapsed while modal stays open", {
      tag: E2E_TAG_FULL_SUITE,
    }, async ({ page, network }) => {
      await stubE2eReleaseDetailWithYoutubeVideoId(
        network,
        E2E_EMBED_MOCK_VIDEO_IDS.playingStateOnly,
      );
      await gotoReleasesWorkspace(page);
      await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
      await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
      await page
        .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
        .click();

      await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
      await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:02", {
        includeHidden: true,
      });
      await expectNoPlaybackSkipReason(
        page,
        E2E_WATCHDOG_SKIP_REASON,
        e2eWatchdogNoSkipWaitMs(),
      );
      await expect(page.getByTestId("fmdReleaseModal")).toBeVisible();
    });
  });

  test("after deployment refresh toast, release modal first play advances dock elapsed", {
    tag: E2E_TAG_FULL_SUITE,
  }, async ({ page, network }) => {
    const e2eAuthUserId = authStatusFactory.authenticated().userId ?? "123";

    await network.use(
      ...createDefaultBuildVersionApiHandlers({
        version: E2E_SERVER_LATEST_BUILD_VERSION,
      }),
    );
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await page.addInitScript(
      ({ storageKey, version }) => {
        localStorage.setItem(storageKey, version);
      },
      {
        storageKey: buildWhatsNewLastSeenStorageKey(e2eAuthUserId),
        version: WHATS_NEW_LATEST_VERSION,
      },
    );

    await gotoReleasesWorkspace(page, { dismissPostDeployOverlays: false });
    await expectDeploymentUpdateToast(page);

    const reloadDone = page.waitForLoadState("load");
    await refreshFromDeploymentUpdateToast(page);
    await reloadDone;

    await expect(page).toHaveURL(/\/collection/, { timeout: 60_000 });
    await expect(page).not.toHaveURL(/fmd_dr=/);
    await dismissPostDeployOverlays(page);
    await expectE2eCollectionLoaded(page);
    await playE2eAlbumOneTrackFromCollection(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePlaybackDockDigControlsVisible(page);
    await expectE2ePlaybackDockElapsedTime(page, "0:01");
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:02");
  });

  test("syncConfirm mock: cold modal first play confirms on watchdog sync probe without skip", {
    tag: E2E_TAG_FULL_SUITE,
  }, async ({ page, network }) => {
    stubE2eDelayedAlbumOneReleaseDetail(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.syncConfirm,
      1500,
    );
    await startE2eAlbumOneTrackPlayback(page);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toBeVisible({ timeout: 20_000 });

    await expectE2eNowPlayingShowsPauseControl(page);

    await expectNoPlaybackSkipReason(
      page,
      E2E_WATCHDOG_SKIP_REASON,
      e2eWatchdogNoSkipWaitMs(),
    );
  });

  test("embed150 mock skips with embed-disabled copy (pairs with remount watchdog context spec)", async ({
    page,
    network,
  }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.embed150,
    );
    await startE2eAlbumOneTrackPlayback(page);

    await expectPlaybackSkipReasonVisible(page, E2E_EMBED_DISABLED_SKIP_REASON);
    await expectE2eNowPlayingRegionContains(
      page,
      e2eTrackRowTitleB(E2E_ALBUM_ONE),
    );
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
  });
});
