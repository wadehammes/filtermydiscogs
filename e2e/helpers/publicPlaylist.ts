import type { NetworkFixture } from "@msw/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { PUBLIC_SHARED_PLAYLIST_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import {
  LOGIN_DEMO_PUBLIC_PLAYLIST_PATH,
  LOGIN_DEMO_PUBLIC_PLAYLIST_TITLE,
} from "src/constants/publicPlaylist.constants";
import { createE2eDemoPublicPlaylistDistinctRowUploadHandlers } from "src/tests/msw/handlers/publicPlaylist";
import { locateVisibleByTestId } from "./locateVisibleByTestId";

export const stubE2eDemoPublicPlaylistDistinctRowUploads = (
  network: NetworkFixture,
) => network.use(...createE2eDemoPublicPlaylistDistinctRowUploadHandlers());

export const waitForPublicPlaylistApi = (page: Page) =>
  page.waitForResponse(
    (response) =>
      response.request().method() === "GET" &&
      response.url().includes("/api/playlists/public/") &&
      response.ok(),
    { timeout: 15_000 },
  );

export const gotoPublicDemoPlaylist = async (page: Page) => {
  await page.goto(LOGIN_DEMO_PUBLIC_PLAYLIST_PATH, {
    waitUntil: "load",
  });

  await expect(page).toHaveURL(new RegExp(LOGIN_DEMO_PUBLIC_PLAYLIST_PATH));
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: LOGIN_DEMO_PUBLIC_PLAYLIST_TITLE,
    }),
  ).toBeVisible({
    timeout: 15_000,
  });

  const publicPlaylistMain = locateVisibleByTestId(page, "fmdPublicPlaylist");
  await expect(publicPlaylistMain).toBeVisible({
    timeout: 15_000,
  });
  await expect(publicPlaylistMain).toHaveAttribute(
    "aria-label",
    PUBLIC_SHARED_PLAYLIST_MAIN_LABEL,
  );
};

export const publicPlaylistTrackItemWithTitle = (
  page: Page,
  trackTitle: string,
): Locator =>
  page
    .getByTestId("fmdPublicPlaylistTrackItem")
    .filter({ hasText: trackTitle });

export const clickPublicPlaylistTrackMainRow = async (
  page: Page,
  trackTitle: string,
) => {
  const item = publicPlaylistTrackItemWithTitle(page, trackTitle);
  await item.locator("button").nth(1).click();
};

export const clickActivePublicPlaylistTrackMainRow = async (page: Page) => {
  const item = page.locator(
    '[data-testid="fmdPublicPlaylistTrackItem"][data-playlist-track-active]',
  );
  await expect(item).toBeVisible({ timeout: 15_000 });
  await item.locator("button").nth(1).click();
};
