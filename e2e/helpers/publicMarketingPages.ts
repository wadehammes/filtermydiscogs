import { expect, type Page } from "@playwright/test";
import {
  ABOUT_PAGE_MAIN_LABEL,
  LEGAL_PAGE_MAIN_LABEL,
} from "src/constants/accessibilityLabels.constants";
import { locateVisibleByTestId } from "./locateVisibleByTestId";

export const expectAboutPageReady = async (page: Page) => {
  await expect(
    page.getByRole("main", { name: ABOUT_PAGE_MAIN_LABEL }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible({
    timeout: 15_000,
  });
};

export const expectLegalPageReady = async (page: Page) => {
  const legalMain = locateVisibleByTestId(page, "fmdLegal");
  await expect(legalMain).toBeVisible({
    timeout: 15_000,
  });
  await expect(
    legalMain.getByRole("heading", { level: 1, name: LEGAL_PAGE_MAIN_LABEL }),
  ).toBeAttached();
};
