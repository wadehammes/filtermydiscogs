import type { Page } from "@playwright/test";
import { EMBED_TRACK_SWITCH_PAUSE_GRACE_MS } from "src/utils/youtubeIframeEvents";

export const E2E_DELAYED_ALBUM_ONE_ENRICH_STUB_MS = 2_500;

export const E2E_EMBED_WATCHDOG_MODAL_OPEN_GRACE_MS = 9_000;

export const waitPastE2eDelayedAlbumOneEnrichStub = async (page: Page) => {
  await page.waitForTimeout(E2E_DELAYED_ALBUM_ONE_ENRICH_STUB_MS + 100);
};

export const waitE2eEmbedWatchdogGraceWithModalOpenAfterPlay = async (
  page: Page,
) => {
  await page.waitForTimeout(E2E_EMBED_WATCHDOG_MODAL_OPEN_GRACE_MS);
};

export const waitE2eEmbedTrackSwitchPauseGrace = async (page: Page) => {
  await page.waitForTimeout(EMBED_TRACK_SWITCH_PAUSE_GRACE_MS);
};
