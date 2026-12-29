import { expect, type Page } from "@playwright/test";
import {
  clickE2eNextTrack,
  expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance,
  expectE2eNowPlayingRegionContains,
  expectE2ePlaybackReadyAfterQueueAdvance,
} from "./playbackQueueAdvance";

export const E2E_PERSISTENT_IFRAME_MARKER_ATTR =
  "data-e2e-persistent-iframe-marker";

export const e2ePersistentYoutubeIframe = (page: Page) =>
  page.getByTestId("fmdPersistentYoutubeIframe");

const nowPlayingRegionOptions = (includeHidden?: boolean) =>
  includeHidden === undefined ? {} : { includeHidden };

export const stampE2ePersistentIframeMarker = async (
  page: Page,
): Promise<string> =>
  page.evaluate((markerAttr) => {
    const iframe = document.querySelector(
      '[data-testid="fmdPersistentYoutubeIframe"]',
    );

    if (!(iframe instanceof HTMLElement)) {
      throw new Error("E2E persistent YouTube iframe is not attached");
    }

    const marker = crypto.randomUUID();
    iframe.setAttribute(markerAttr, marker);
    return marker;
  }, E2E_PERSISTENT_IFRAME_MARKER_ATTR);

export const expectE2ePersistentIframeMarker = async (
  page: Page,
  marker: string,
) => {
  await expect(e2ePersistentYoutubeIframe(page)).toHaveAttribute(
    E2E_PERSISTENT_IFRAME_MARKER_ATTR,
    marker,
    { timeout: 15_000 },
  );
};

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
};
