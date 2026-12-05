import { expect, type Page } from "@playwright/test";
import { CRATE_ACTIONS_TOOLBAR_LABEL } from "src/constants/accessibilityLabels.constants";

export const openCrateEditDialogFromDetail = async (page: Page) => {
  await page.getByRole("button", { name: CRATE_ACTIONS_TOOLBAR_LABEL }).click();
  await page.getByRole("menuitem", { name: "Edit crate" }).click();
  await expect(page.getByTestId("fmdEditCrateDialog")).toBeVisible({
    timeout: 15_000,
  });
};

export const enableGigPackingInEditDialog = async (page: Page) => {
  const checkbox = page.getByRole("checkbox", {
    name: "Show gig packing checklist",
  });

  if (!(await checkbox.isChecked())) {
    await checkbox.click();
  }

  await expect(checkbox).toBeChecked();
};

export const markReleasePackedOnCrateDetail = async (
  page: Page,
  releaseTitle: string,
) => {
  const packButton = page.getByRole("button", {
    name: `Mark ${releaseTitle} as packed for gig`,
  });
  await packButton.click();
  await expect(
    page.getByRole("button", {
      name: `Unmark ${releaseTitle} as packed for gig`,
    }),
  ).toBeVisible({ timeout: 15_000 });
};
