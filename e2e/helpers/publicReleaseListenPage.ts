import { expect, type Page } from "@playwright/test";
import { PUBLIC_RELEASE_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";

export const gotoPublicReleaseListenPage = async (
  page: Page,
  releaseId: number | string,
) => {
  await page.goto(`/release/${releaseId}`, { waitUntil: "load" });
  await expect(
    page.getByRole("main", { name: PUBLIC_RELEASE_PAGE_MAIN_LABEL }),
  ).toBeVisible({ timeout: 30_000 });
};
