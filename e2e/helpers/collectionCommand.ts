import { expect, type Page } from "@playwright/test";
import { isDesktopAppNavViewport } from "./viewportLayout";

export const openCollectionCommandPaletteDesktop = async (page: Page) => {
  await page.getByTestId("fmdCollectionCommandOpenChip").click();
  await expect(page.getByTestId("fmdCollectionCommandPalette")).toBeVisible({
    timeout: 15_000,
  });
};

export const openCollectionCommandPaletteMobile = async (page: Page) => {
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu).toBeVisible();
  await menu.getByTestId("fmdMobileCollectionCommandAsk").click();
  await expect(page.getByTestId("fmdCollectionCommandPalette")).toBeVisible({
    timeout: 15_000,
  });
};

export const openCollectionCommandPalette = async (page: Page) => {
  if (isDesktopAppNavViewport(page.viewportSize())) {
    await openCollectionCommandPaletteDesktop(page);
    return;
  }

  await openCollectionCommandPaletteMobile(page);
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
