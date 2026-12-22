import {
  E2E_ALBUM_ONE,
  E2E_ALBUM_THREE,
  E2E_ALBUM_TWO,
} from "src/tests/msw/e2eSession.constants";
import { E2E_TAG_DESKTOP_ONLY } from "./e2eProjectTags.constants";
import { expect, test } from "./fixtures/msw.fixture";
import { e2eReleaseCards } from "./helpers/authenticatedExpectations";
import { selectComboboxFilter } from "./helpers/filtersBar";
import {
  expectDefaultE2eCollectionSummary,
  expectShowingReleaseCount,
  searchReleasesCollection,
} from "./helpers/releasesCollection";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

const SAVED_VIEW_NAME = "Indie only";

test.describe("authenticated collection gaps (MSW)", () => {
  test.beforeEach(async ({ page }) => {
    await gotoReleasesWorkspace(page);
  });

  test("search with no matches shows the empty state then clearing restores the grid", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await expectDefaultE2eCollectionSummary(page);
    await searchReleasesCollection(page, "no-such-e2e-release");
    await expect(page.getByTestId("fmdEmptyState")).toBeVisible();
    await expect(page.getByText("No releases found")).toBeVisible();
    await searchReleasesCollection(page, "");
    await expectDefaultE2eCollectionSummary(page);
    await expect(e2eReleaseCards(page)).toHaveCount(3);
  });

  test("format filter keeps only matching releases", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await selectComboboxFilter(page, "Format Type", "Vinyl");
    await expectShowingReleaseCount(page, 1);
    await expect(
      e2eReleaseCards(page).filter({ hasText: E2E_ALBUM_ONE }),
    ).toBeVisible();
    await expect(
      e2eReleaseCards(page).filter({ hasText: E2E_ALBUM_TWO }),
    ).toHaveCount(0);
  });

  test("year filter keeps only matching releases", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await selectComboboxFilter(page, "Release Year", "2019");
    await expectShowingReleaseCount(page, 1);
    await expect(
      e2eReleaseCards(page).filter({ hasText: E2E_ALBUM_THREE }),
    ).toBeVisible();
    await expect(
      e2eReleaseCards(page).filter({ hasText: E2E_ALBUM_ONE }),
    ).toHaveCount(0);
  });

  test("saves the current filters as a view and reapplies them after reset", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await selectComboboxFilter(page, "Genre & Style", "Indie Rock");
    await expectShowingReleaseCount(page, 1);

    await page
      .getByRole("button", { name: "Views and filter actions" })
      .click();
    await page.getByRole("menuitem", { name: "Save current view…" }).click();
    await expect(
      page.getByRole("dialog", { name: "Save current view" }),
    ).toBeVisible();
    await page
      .getByRole("textbox", { name: "View name" })
      .fill(SAVED_VIEW_NAME);
    await page.getByRole("button", { name: "Save view" }).click();
    await expect(page.getByText("View saved", { exact: true })).toBeVisible();

    await page
      .getByRole("button", { name: `Views, ${SAVED_VIEW_NAME} selected` })
      .click();
    await page.getByRole("menuitem", { name: "Reset filters" }).click();
    await expectDefaultE2eCollectionSummary(page);

    await page
      .getByRole("button", { name: "Views and filter actions" })
      .click();
    await page.getByRole("menuitemradio", { name: SAVED_VIEW_NAME }).click();
    await expectShowingReleaseCount(page, 1);
    await expect(
      e2eReleaseCards(page).filter({ hasText: E2E_ALBUM_ONE }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: `Views, ${SAVED_VIEW_NAME} selected`,
      }),
    ).toBeVisible();
    await expect(
      e2eReleaseCards(page).filter({ hasText: E2E_ALBUM_THREE }),
    ).toHaveCount(0);
  });
});
