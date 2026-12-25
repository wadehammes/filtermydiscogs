import { expect, type Page } from "@playwright/test";
import {
  E2E_PLAYLIST_MULTI_NAME,
  E2E_PLAYLIST_NAME,
  E2E_PLAYLIST_SAME_ALBUM_NAME,
  E2E_PLAYLIST_SKIP_FORWARD_NAME,
  E2E_PLAYLIST_UNPLAYABLE_TRACK_TITLE,
} from "src/tests/msw/e2ePlaylist.constants";
import { e2eTrackRowTitle } from "src/tests/msw/e2eReleaseDetailData";
import { E2E_ALBUM_ONE } from "src/tests/msw/e2eSession.constants";
import { formatTrackPositionTitle } from "src/utils/userTrack";

export const openDesktopPlaylistDrawer = async (page: Page) => {
  await page
    .getByTestId("fmdCollectionSidePanelToggle")
    .getByRole("button", { name: "Playlists, open panel" })
    .click();

  await expect(page.getByTestId("fmdPlaylistDrawer")).toBeVisible({
    timeout: 15_000,
  });
};

export const selectE2ePlaylistInDrawer = async (page: Page) => {
  const selector = page.getByTestId("fmdPlaylistSelector");
  await expect(selector).toBeVisible({ timeout: 15_000 });
  await selector.getByRole("combobox").click();
  await page.getByRole("option", { name: `${E2E_PLAYLIST_NAME} (1)` }).click();
};

export const selectE2eMultiTrackPlaylistInDrawer = async (page: Page) => {
  const selector = page.getByTestId("fmdPlaylistSelector");
  await expect(selector).toBeVisible({ timeout: 15_000 });
  await selector.getByRole("combobox").click();
  await page
    .getByRole("option", { name: `${E2E_PLAYLIST_MULTI_NAME} (3)` })
    .click();
};

export const selectE2eSameAlbumPlaylistInDrawer = async (page: Page) => {
  const selector = page.getByTestId("fmdPlaylistSelector");
  await expect(selector).toBeVisible({ timeout: 15_000 });
  await selector.getByRole("combobox").click();
  await page
    .getByRole("option", { name: `${E2E_PLAYLIST_SAME_ALBUM_NAME} (2)` })
    .click();
};

export const selectE2eSkipForwardPlaylistInDrawer = async (page: Page) => {
  const selector = page.getByTestId("fmdPlaylistSelector");
  await expect(selector).toBeVisible({ timeout: 15_000 });
  await selector.getByRole("combobox").click();
  await page
    .getByRole("option", { name: `${E2E_PLAYLIST_SKIP_FORWARD_NAME} (2)` })
    .click();
};

export const playE2ePlaylistTrackFromRow = async (page: Page) => {
  await playE2ePlaylistTrackFromRowByAlbum(page, E2E_ALBUM_ONE);
};

export const playE2ePlaylistUnplayableTrackFromRow = async (page: Page) => {
  const trackRowTitle = formatTrackPositionTitle(
    "A",
    E2E_PLAYLIST_UNPLAYABLE_TRACK_TITLE,
  );

  await page
    .getByTestId("fmdPlaylistDrawerTrackItem")
    .filter({ hasText: trackRowTitle })
    .locator("button")
    .filter({ hasText: trackRowTitle })
    .click();
};

export const playE2ePlaylistTrackFromRowByAlbum = async (
  page: Page,
  albumTitle: string,
) => {
  const trackRowTitle = e2eTrackRowTitle(albumTitle);

  await page
    .getByTestId("fmdPlaylistDrawerTrackItem")
    .filter({ hasText: trackRowTitle })
    .locator("button")
    .filter({ hasText: trackRowTitle })
    .click();
};

export const playE2ePlaylistFromDrawerFooter = async (page: Page) => {
  await page
    .getByTestId("fmdPlaylistDrawerFooter")
    .getByRole("button", { name: "Play" })
    .click();
};

export const queueE2ePlaylistFromDrawerFooter = async (page: Page) => {
  await page.getByTestId("fmdPlaylistDrawerAddToQueueButton").click();
};

export const expectActivePlaylistTrackShowsPausedIndicator = async (
  page: Page,
) => {
  const trackRowTitle = e2eTrackRowTitle(E2E_ALBUM_ONE);
  const activeRow = page.getByTestId("fmdPlaylistDrawerTrackItem").filter({
    has: page.getByRole("button", { name: trackRowTitle }),
  });

  await expect(activeRow).toBeVisible({ timeout: 15_000 });
  await expect(activeRow.getByTestId("fmdPlayingIndicator")).toHaveAttribute(
    "data-playback-state",
    "paused",
    { timeout: 15_000 },
  );
};
