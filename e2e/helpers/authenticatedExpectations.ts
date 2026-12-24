import { expect, type Locator, type Page } from "@playwright/test";
import { SIGN_IN_REGION_LABEL } from "src/constants/accessibilityLabels.constants";
import { COLLECTION_RELEASE_COUNT_STATUS_TEST_ID } from "src/constants/collectionGridPagination.constants";
import {
  E2E_COLLECTION_RELEASE_COUNT,
  e2eCollectionSummaryLabel,
  e2eDashboardCollectionHeading,
} from "src/tests/msw/e2eSession.constants";

export async function expectNotOnLogin(page: Page) {
  await expect(
    page.getByRole("region", { name: SIGN_IN_REGION_LABEL }),
  ).toHaveCount(0, { timeout: 60_000 });
}

export async function expectLoginLanding(page: Page) {
  await expect(
    page.getByRole("region", { name: SIGN_IN_REGION_LABEL }),
  ).toBeVisible();
}

export const e2eReleaseCards = (page: Page): Locator =>
  page.locator(
    '[data-testid="fmdReleaseCard"], [data-testid="fmdMobileReleaseCard"]',
  );

const switchToCardViewButton = (page: Page) =>
  page.getByRole("button", { name: "Grid" });

export async function expectE2eCollectionLoaded(page: Page) {
  await expect(
    page.getByTestId(COLLECTION_RELEASE_COUNT_STATUS_TEST_ID),
  ).toHaveText(e2eCollectionSummaryLabel(), { timeout: 30_000 });

  await expect(async () => {
    let cardCount = await e2eReleaseCards(page).count();
    if (cardCount === E2E_COLLECTION_RELEASE_COUNT) {
      return;
    }

    const switchToCard = switchToCardViewButton(page);
    if (await switchToCard.isVisible()) {
      await switchToCard.click();
      cardCount = await e2eReleaseCards(page).count();
    }

    expect(cardCount).toBe(E2E_COLLECTION_RELEASE_COUNT);
  }).toPass({ timeout: 30_000 });
}

export async function expectE2eDashboardLoaded(page: Page) {
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: e2eDashboardCollectionHeading(),
    }),
  ).toBeVisible({ timeout: 30_000 });
}

export async function expectE2eSettingsPageReady(page: Page) {
  await expect(
    page.getByRole("heading", { level: 1, name: "Settings" }),
  ).toBeVisible({ timeout: 30_000 });
}

export async function expectE2eCratesHubReady(page: Page) {
  await expect(
    page.getByRole("heading", { level: 1, name: "Crates" }),
  ).toBeVisible({ timeout: 30_000 });
}
