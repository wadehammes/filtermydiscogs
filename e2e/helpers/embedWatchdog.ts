import type { NetworkFixture } from "@msw/playwright";
import { expect, type Page } from "@playwright/test";
import {
  E2E_EMBED_MOCK_DELAYED_PLAYING_MS,
  E2E_EMBED_MOCK_VIDEO_IDS,
} from "src/constants/e2eEmbedMock.constants";
import { e2eTrackPlayButtonLabel } from "src/tests/msw/e2eReleaseDetailData";
import {
  createE2eDelayedReleaseByIdHandler,
  createE2eReleaseByIdHandler,
} from "src/tests/msw/e2eReleaseHandlers";
import {
  E2E_ALBUM_ONE,
  E2E_DISCOGS_RELEASE_ID_ONE,
} from "src/tests/msw/e2eSession.constants";
import { PLAYBACK_EMBED_INITIAL_PRESENTATION_WATCHDOG_GRACE_MS } from "src/utils/playbackEmbedSession";
import {
  PLAYBACK_EMBED_UNAVAILABLE_WATCHDOG_AFTER_SKIP_BONUS_MS,
  PLAYBACK_EMBED_UNAVAILABLE_WATCHDOG_LOADING_REARMS,
  PLAYBACK_EMBED_UNAVAILABLE_WATCHDOG_MS,
  PLAYBACK_EMBED_UNAVAILABLE_WATCHDOG_SLOW_MS,
  resolvePlaybackVideoUiLoadingTimeoutMsForArmMs,
} from "src/utils/playbackEmbedStartWatchdog";
import {
  closeReleaseModal,
  expectReleaseModalShowsE2eTracklist,
  openReleaseModalByTitle,
} from "./releaseModal";
import { gotoReleasesWorkspace } from "./releasesWorkspace";

export const E2E_WATCHDOG_SKIP_REASON =
  "Private, removed, blocked, or still loading";

export const E2E_YOUTUBE_ERROR_SKIP_REASON = "Private or removed on YouTube";

export const E2E_EMBED_DISABLED_SKIP_REASON = "Cannot play in embedded player";

export const e2eWatchdogNoSkipWaitMs = () =>
  resolvePlaybackVideoUiLoadingTimeoutMsForArmMs(
    PLAYBACK_EMBED_UNAVAILABLE_WATCHDOG_MS,
  ) +
  PLAYBACK_EMBED_UNAVAILABLE_WATCHDOG_AFTER_SKIP_BONUS_MS +
  2000;

export const e2eWatchdogDelayedNoSkipWaitMs = () =>
  Math.max(e2eWatchdogNoSkipWaitMs(), E2E_EMBED_MOCK_DELAYED_PLAYING_MS + 2000);

export const e2eWatchdogSkipVisibleTimeoutMs = () =>
  resolvePlaybackVideoUiLoadingTimeoutMsForArmMs(
    PLAYBACK_EMBED_UNAVAILABLE_WATCHDOG_SLOW_MS,
  ) +
  PLAYBACK_EMBED_INITIAL_PRESENTATION_WATCHDOG_GRACE_MS *
    (PLAYBACK_EMBED_UNAVAILABLE_WATCHDOG_LOADING_REARMS + 1) +
  PLAYBACK_EMBED_UNAVAILABLE_WATCHDOG_AFTER_SKIP_BONUS_MS +
  3000;

export const expectE2ePersistentEmbedSrcMatches = async (
  page: Page,
  pattern: RegExp,
) => {
  await expect(page.getByTestId("fmdPersistentYoutubeIframe")).toHaveAttribute(
    "src",
    pattern,
    { timeout: 15_000 },
  );
};

export const expectE2eMockEmbedVideoId = async (
  page: Page,
  videoId: string,
) => {
  await expect(
    page
      .frameLocator('[data-testid="fmdPersistentYoutubeIframe"]')
      .locator("html"),
  ).toHaveAttribute("data-e2e-video-id", videoId, { timeout: 15_000 });
};

export const expectE2ePersistentEmbedSrcWithoutUrlAutoplay = async (
  page: Page,
) => {
  const iframe = page.getByTestId("fmdPersistentYoutubeIframe");
  await expect(iframe).toBeAttached({ timeout: 15_000 });

  await expect(iframe).not.toHaveAttribute("src", /autoplay=1/);
};

export const stubE2eReleaseDetailWithYoutubeVideoId = (
  network: NetworkFixture,
  youtubeVideoId: string,
) =>
  network.use(
    createE2eReleaseByIdHandler({ albumOneYoutubeVideoId: youtubeVideoId }),
  );

export const stubE2eAlbumOneDualTrackPlayingStateOnly = (
  network: NetworkFixture,
) =>
  network.use(
    createE2eReleaseByIdHandler({
      albumOneDualTrackDistinctVideos: true,
      albumOneDualTrackTrackAYoutubeVideoId:
        E2E_EMBED_MOCK_VIDEO_IDS.playingStateOnly,
      albumOneDualTrackTrackBYoutubeVideoId:
        E2E_EMBED_MOCK_VIDEO_IDS.playingStateOnlyAlt,
    }),
  );

export const stubE2eDelayedAlbumOneReleaseDetail = (
  network: NetworkFixture,
  youtubeVideoId: string,
  delayMs: number,
) =>
  network.use(
    createE2eDelayedReleaseByIdHandler({
      albumOneYoutubeVideoId: youtubeVideoId,
      delayMs,
      delayedReleaseIds: new Set([String(E2E_DISCOGS_RELEASE_ID_ONE)]),
    }),
  );

export const playE2eAlbumOneTrackFromCollection = async (page: Page) => {
  await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
  await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
  await page
    .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
    .click();
  await closeReleaseModal(page);
};

export const startE2eAlbumOneTrackPlayback = async (page: Page) => {
  await gotoReleasesWorkspace(page);
  await playE2eAlbumOneTrackFromCollection(page);
};

export const expectPlaybackSkipReasonVisible = async (
  page: Page,
  reason: string,
) => {
  await expect(page.getByText(reason, { exact: false })).toBeVisible({
    timeout: e2eWatchdogSkipVisibleTimeoutMs(),
  });
};

export const expectNoPlaybackSkipReason = async (
  page: Page,
  reason: string,
  waitMs: number,
) => {
  await page.waitForTimeout(waitMs);
  await expect(page.getByText(reason, { exact: false })).toHaveCount(0);
};
