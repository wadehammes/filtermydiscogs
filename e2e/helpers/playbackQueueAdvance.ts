import type { NetworkFixture } from "@msw/playwright";
import { expect, type Page } from "@playwright/test";
import { NOW_PLAYING_REGION_LABEL } from "src/constants/accessibilityLabels.constants";
import {
  createE2eReleaseBatchHandler,
  createE2eReleaseByIdHandler,
} from "src/tests/msw/e2eReleaseHandlers";
import { dismissPostDeployOverlays } from "./deploymentUpdateToast";
import { expectE2eNowPlayingShowsPauseControl } from "./embedTransportSync";
import {
  expectE2ePlaybackDockDigControlsVisible,
  expectE2ePlaybackDockElapsedTimeEventuallyAtLeast,
  parsePlaybackDockElapsedLabelSeconds,
} from "./playbackDockControls";

export const stubE2eAlbumYoutubeVideoIds = (
  network: NetworkFixture,
  options: {
    albumOneYoutubeVideoId?: string;
    albumTwoYoutubeVideoId?: string;
    albumOneDualTrackDistinctVideos?: boolean;
    albumOneDualTrackTrackAYoutubeVideoId?: string;
    albumOneDualTrackTrackBYoutubeVideoId?: string;
  },
) =>
  network.use(
    createE2eReleaseByIdHandler(options),
    createE2eReleaseBatchHandler(options),
  );

const nowPlayingRegion = (page: Page) =>
  page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL });

export const clickE2eNextTrack = async (page: Page) => {
  await dismissPostDeployOverlays(page);

  const next = nowPlayingRegion(page).getByRole("button", {
    name: "Next track",
  });
  await expect(next).toBeEnabled({ timeout: 30_000 });
  await next.click();
};

export const expectE2ePlaybackDockScrubEnabled = async (page: Page) => {
  const scrub = nowPlayingRegion(page).getByTestId(
    "fmdReleaseMiniPlayerDigScrub",
  );
  await expect(scrub.getByRole("slider").first()).toBeEnabled({
    timeout: 30_000,
  });
};

export const expectE2eNowPlayingRegionContains = async (
  page: Page,
  text: string,
  options?: { includeHidden?: boolean },
) => {
  await expect(
    page.getByRole("region", {
      name: NOW_PLAYING_REGION_LABEL,
      includeHidden: options?.includeHidden ?? false,
    }),
  ).toContainText(text, {
    timeout: 30_000,
  });
};

export const expectE2ePlaybackReadyAfterQueueAdvance = async (page: Page) => {
  await expectE2eNowPlayingShowsPauseControl(page);
  await expectE2ePlaybackDockDigControlsVisible(page);
  await expectE2ePlaybackDockScrubEnabled(page);
};

export const expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance = async (
  page: Page,
) => {
  const elapsedSpan = nowPlayingRegion(page)
    .getByTestId("fmdPlaybackDockTimeLabel")
    .locator("span")
    .first();

  await expect
    .poll(
      async () =>
        parsePlaybackDockElapsedLabelSeconds(await elapsedSpan.innerText()),
      { timeout: 30_000 },
    )
    .toBeLessThanOrEqual(2);

  await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:02");
};
