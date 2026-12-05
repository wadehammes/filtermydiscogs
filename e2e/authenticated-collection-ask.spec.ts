import { expect } from "@playwright/test";
import {
  E2E_TAG_DESKTOP_ONLY,
  E2E_TAG_MOBILE_ONLY,
} from "./e2eProjectTags.constants";
import { test } from "./fixtures/msw.fixture";
import {
  openCollectionCommandPaletteDesktop,
  openCollectionCommandPaletteMobile,
  runCollectionCommandFilterPreview,
} from "./helpers/collectionCommand";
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

  test("mobile opens the Collection Ask palette from the header", {
    tag: E2E_TAG_MOBILE_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await openCollectionCommandPaletteMobile(page);
    await expect(
      page.getByTestId("fmdCollectionCommandExamples"),
    ).toBeVisible();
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
