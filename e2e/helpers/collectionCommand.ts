import { expect, type Page } from "@playwright/test";
import { COLLECTION_COMMAND_CREATE_SET_CRATE_LABEL } from "src/constants/collectionCommandSetList.constants";

export const openCollectionCommandPaletteDesktop = async (page: Page) => {
  await page.getByTestId("fmdCollectionCommandOpenChip").click();
  await expect(page.getByTestId("fmdCollectionCommandPalette")).toBeVisible({
    timeout: 15_000,
  });
};

export const openCollectionCommandPaletteMobile = async (page: Page) => {
  const ask = page.getByTestId("fmdMobileCollectionCommandAsk");
  await expect(ask).toBeVisible();
  await ask.click();
  await expect(page.getByTestId("fmdCollectionCommandPalette")).toBeVisible({
    timeout: 15_000,
  });
};

export const runCollectionCommandFilterPreview = async (
  page: Page,
  prompt: string,
) => {
  const palette = page.getByTestId("fmdCollectionCommandPalette");
  const input = page.getByTestId("fmdCollectionCommandInput");
  await input.fill(prompt);
  await input.press("Enter");

  await expect(
    palette.getByRole("option", { name: "Apply filters" }),
  ).toBeVisible({
    timeout: 30_000,
  });
};

export const runCollectionCommandSetListPreview = async (
  page: Page,
  prompt: string,
) => {
  const palette = page.getByTestId("fmdCollectionCommandPalette");
  const input = page.getByTestId("fmdCollectionCommandInput");
  await input.fill(prompt);
  await input.press("Enter");

  await expect(
    palette.getByRole("option", {
      name: COLLECTION_COMMAND_CREATE_SET_CRATE_LABEL,
    }),
  ).toBeVisible({
    timeout: 30_000,
  });
};
