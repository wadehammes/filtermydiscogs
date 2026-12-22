import { expect, type Page } from "@playwright/test";

export const selectGenreStyleFilter = async (page: Page, style: string) => {
  await selectComboboxFilter(page, "Genre & Style", style);
};

export const selectComboboxFilter = async (
  page: Page,
  comboboxName: string,
  optionName: string,
) => {
  await page.getByRole("combobox", { name: comboboxName }).click();
  const option = page.getByRole("option", { name: optionName, exact: true });
  await expect(option).toBeVisible();
  await expect(option).toBeInViewport();
  await option.click();
  await page.keyboard.press("Escape");
};
