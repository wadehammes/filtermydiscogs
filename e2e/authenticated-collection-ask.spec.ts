import { expect } from "@playwright/test";
import { COLLECTION_COMMAND_EXAMPLE_SET_LIST_STYLE_FALLBACK } from "src/constants/collectionCommand.constants";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import {
  E2E_TAG_DESKTOP_ONLY,
  E2E_TAG_MOBILE_ONLY,
} from "./e2eProjectTags.constants";
import { test } from "./fixtures/msw.fixture";
import {
  openCollectionCommandPaletteDesktop,
  openCollectionCommandPaletteMobile,
  runCollectionCommandFilterPreview,
  runCollectionCommandSetListPreview,
} from "./helpers/collectionCommand";
import { expectE2eNowPlayingShowsPauseControl } from "./helpers/embedTransportSync";
import {
  playE2eAlbumOneTrackFromCollection,
  stubE2eReleaseDetailWithYoutubeVideoId,
} from "./helpers/embedWatchdog";
import { expectE2eCollectionCommandPaletteAbovePlaybackDock } from "./helpers/playbackDockLayout";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated collection ask (MSW)", () => {
  test("desktop opens the Collection Ask palette from the filter bar", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await openCollectionCommandPaletteDesktop(page);
    await expect(
      page.getByTestId("fmdCollectionCommandExamples"),
    ).toBeVisible();
  });

  test("desktop opens the Collection Ask palette from the keyboard shortcut", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await page.keyboard.press("Control+Shift+KeyK");
    await expect(page.getByTestId("fmdCollectionCommandPalette")).toBeVisible({
      timeout: 15_000,
    });
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("fmdCollectionCommandPalette")).toHaveCount(
      0,
    );
  });

  test("mobile opens the Collection Ask palette from the header", {
    tag: E2E_TAG_MOBILE_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await openCollectionCommandPaletteMobile(page);
    await expect(
      page.getByTestId("fmdCollectionCommandExamples"),
    ).toBeVisible();
  });

  test("mobile collection ask stays above the playback dock while playing", {
    tag: E2E_TAG_MOBILE_ONLY,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await gotoReleasesWorkspace(page);
    await playE2eAlbumOneTrackFromCollection(page);
    await expectE2eNowPlayingShowsPauseControl(page);
    await openCollectionCommandPaletteMobile(page);
    await expectE2eCollectionCommandPaletteAbovePlaybackDock(page);
  });

  test("desktop runs a filter interpret and shows apply filters", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await openCollectionCommandPaletteDesktop(page);
    await runCollectionCommandFilterPreview(
      page,
      "electronic records for tonight",
    );
    await page
      .getByTestId("fmdCollectionCommandPalette")
      .getByRole("option", { name: "Apply filters" })
      .click();
    await expect(
      page.getByTestId("fmdCollectionCommandPalette"),
    ).not.toBeVisible({
      timeout: 15_000,
    });
  });

  test("desktop runs a set-list interpret and shows create set crate", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await openCollectionCommandPaletteDesktop(page);
    await runCollectionCommandSetListPreview(
      page,
      `I'm DJing a club, I want ${COLLECTION_COMMAND_EXAMPLE_SET_LIST_STYLE_FALLBACK}, dark and groovy`,
    );
    await expect(
      page.getByTestId("fmdCollectionCommandPalette").getByText("E2E club set"),
    ).toBeVisible();
  });

  test("mobile runs a filter interpret and shows apply filters", {
    tag: E2E_TAG_MOBILE_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await openCollectionCommandPaletteMobile(page);
    await runCollectionCommandFilterPreview(
      page,
      "electronic records for tonight",
    );
    await page
      .getByTestId("fmdCollectionCommandPalette")
      .getByRole("option", { name: "Apply filters" })
      .click();
    await expect(
      page.getByTestId("fmdCollectionCommandPalette"),
    ).not.toBeVisible({
      timeout: 15_000,
    });
  });
});
