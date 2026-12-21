import { NOW_PLAYING_REGION_LABEL } from "src/constants/accessibilityLabels.constants";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { e2eTrackRowTitleB } from "src/tests/msw/e2eReleaseDetailData";
import { E2E_ALBUM_ONE } from "src/tests/msw/e2eSession.constants";
import { E2E_TAG_FULL_SUITE } from "./e2eProjectTags.constants";
import { expect, test } from "./fixtures/msw.fixture";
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
  startE2eAlbumOneTrackPlayback,
  stubE2eDelayedAlbumOneReleaseDetail,
  stubE2eReleaseDetailWithYoutubeVideoId,
} from "./helpers/embedWatchdog";
import { expectE2eNowPlayingRegionContains } from "./helpers/playbackQueueAdvance";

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
