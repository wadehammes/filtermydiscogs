import { expect, type Page } from "@playwright/test";
import { formatCollectionReleaseCountAccessibleLabel } from "src/constants/collectionGridPagination.constants";
import { e2eCollectionSummaryAccessibleLabel } from "src/tests/msw/e2eSession.constants";
import { e2eReleaseCards } from "./authenticatedExpectations";
import {
  collectionReleaseCountStatus,
  expectCollectionReleaseCountAccessibleName,
} from "./collectionReleaseCountStatus";
import { isDesktopAppNavViewport } from "./viewportLayout";

export const expectShowingReleaseCount = async (page: Page, count: number) => {
  await expect(collectionReleaseCountStatus(page)).toBeVisible();
  await expectCollectionReleaseCountAccessibleName(
    page,
    formatCollectionReleaseCountAccessibleLabel(count),
  );
};

export const expectDefaultE2eCollectionSummary = async (page: Page) => {
  await expect(collectionReleaseCountStatus(page)).toBeVisible();
  await expectCollectionReleaseCountAccessibleName(
    page,
    e2eCollectionSummaryAccessibleLabel(),
  );
};

export const searchReleasesCollection = async (page: Page, query: string) => {
  if (!isDesktopAppNavViewport(page.viewportSize())) {
    await page.getByRole("button", { name: "Open filters" }).click();
    await expect(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
  }

  const search = page.getByRole("textbox", { name: /search/i });
  await search.fill(query);
  await search.blur();
};

export const closeMobileFiltersDrawer = async (page: Page) => {
  const closeButton = page.getByRole("button", { name: "Close filters" });
  if (await closeButton.isVisible()) {
    await closeButton.click();
    await expect(page.getByRole("dialog", { name: "Filters" })).toHaveCount(0);
  }
};

export const switchCollectionView = async (
  page: Page,
  view: "card" | "list",
) => {
  const label = view === "card" ? "Grid" : "Table";
  await page.getByRole("button", { name: label }).click();
};

export const expectCardGridVisible = async (page: Page) => {
  await expect(e2eReleaseCards(page).first()).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Collection releases" }),
  ).toHaveCount(0);
};

export const expectListTableVisible = async (page: Page) => {
  await expect(
    page.getByRole("table", { name: "Collection releases" }),
  ).toBeVisible();
  await expect(e2eReleaseCards(page)).toHaveCount(0);
};

const randomViewEntryButton = (page: Page) =>
  page
    .getByRole("button", { name: "Random", exact: true })
    .or(page.getByRole("button", { name: "Show a random release" }));

export const switchToRandomView = async (page: Page) => {
  await randomViewEntryButton(page).click();
};

export const exitRandomView = async (page: Page) => {
  const gridExit = page
    .getByRole("button", { name: "Exit random mode" })
    .filter({ hasText: "Exit random mode" });
  if (await gridExit.isVisible()) {
    await gridExit.click();
    return;
  }

  await page.getByRole("button", { name: "Exit random mode" }).click();
};

export const expectRandomViewShowsSingleRelease = async (page: Page) => {
  await expect(e2eReleaseCards(page)).toHaveCount(1);
};

export const expectCollectionToolbarVisible = async (page: Page) => {
  await expect(collectionReleaseCountStatus(page)).toBeVisible();
};

export const expectCollectionToolbarHidden = async (page: Page) => {
  await expect(collectionReleaseCountStatus(page)).toHaveCount(0);
};
