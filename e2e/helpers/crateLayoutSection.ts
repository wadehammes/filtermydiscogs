import { expect, type Page } from "@playwright/test";
import { CRATE_LAYOUT_ADD_SECTION_BUTTON_LABEL } from "src/constants/accessibilityLabels.constants";

const LAYOUT_MIGRATION_TOAST_PATTERN = /database migration is applied/i;

export const clickFirstAddSectionOnCrateDetail = async (page: Page) => {
  const insertZone = page
    .locator('[data-testid^="fmdCrateLayoutInsertDrop-"]')
    .first();

  await insertZone.hover();
  await insertZone
    .getByRole("button", { name: CRATE_LAYOUT_ADD_SECTION_BUTTON_LABEL })
    .click();
};

export const expectCrateLayoutMigrationToastHidden = async (page: Page) => {
  await expect(page.getByText(LAYOUT_MIGRATION_TOAST_PATTERN)).toHaveCount(0);
  await expect(page.getByText("Failed to update crate layout")).toHaveCount(0);
};

export const waitForCrateLayoutPutResponse = (page: Page) =>
  page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      /\/api\/crates\/[^/]+\/layout$/.test(new URL(response.url()).pathname),
  );

export const confirmRemoveCrateSection = async (
  page: Page,
  label: string,
  options?: { waitForLayoutSave?: boolean },
) => {
  await page.getByRole("button", { name: `Remove section ${label}` }).click();
  await expect(
    page.getByText(
      `Remove "${label}" from this crate? Releases stay in the list; nested groups move up one level.`,
    ),
  ).toBeVisible();

  const layoutPut = options?.waitForLayoutSave
    ? waitForCrateLayoutPutResponse(page)
    : null;

  await page
    .getByTestId("fmdConfirmDialog")
    .getByRole("button", { name: "Remove section" })
    .click();

  if (layoutPut) {
    const response = await layoutPut;
    expect(response.status()).toBe(200);
    await expectCrateLayoutMigrationToastHidden(page);
  }
};
