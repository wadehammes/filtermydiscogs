import { expect, type Page } from "@playwright/test";
import {
  clickE2eNextTrack,
  expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance,
  expectE2eNowPlayingRegionContains,
  expectE2ePlaybackReadyAfterQueueAdvance,
} from "./playbackQueueAdvance";

export const e2ePersistentYoutubeIframe = (page: Page) =>
  page.getByTestId("fmdPersistentYoutubeIframe");

export const expectE2ePersistentIframeStaysMounted = async (page: Page) => {
  await expect(e2ePersistentYoutubeIframe(page)).toHaveCount(1);
  await expect(e2ePersistentYoutubeIframe(page)).toBeAttached();
};

const nowPlayingRegionOptions = (includeHidden?: boolean) =>
  includeHidden === undefined ? {} : { includeHidden };

export const expectE2eStartPlaybackThenDockNext = async (
  page: Page,
  options: {
    nowPlayingAfterStart: string;
    nowPlayingAfterNext: string;
    includeHidden?: boolean;
  },
) => {
  const regionOptions = nowPlayingRegionOptions(options.includeHidden);

  await expectE2ePlaybackReadyAfterQueueAdvance(page);
  await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
  await expectE2eNowPlayingRegionContains(
    page,
    options.nowPlayingAfterStart,
    regionOptions,
  );

  await clickE2eNextTrack(page);

  await expectE2ePlaybackReadyAfterQueueAdvance(page);
  await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
  await expectE2eNowPlayingRegionContains(
    page,
    options.nowPlayingAfterNext,
    regionOptions,
  );
  await expectE2ePersistentIframeStaysMounted(page);
};
