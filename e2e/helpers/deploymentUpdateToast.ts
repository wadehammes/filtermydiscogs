import { expect, type Page } from "@playwright/test";
import { WHATS_NEW_MODAL_TITLE } from "src/constants/whatsNew.constants";

export const deploymentUpdateToast = (page: Page) =>
  page.getByText("Update available", { exact: true });

export const expectDeploymentUpdateToast = async (page: Page) => {
  await expect(deploymentUpdateToast(page)).toBeVisible({ timeout: 30_000 });
  await expect(
    page.getByRole("button", { name: "Refresh", exact: true }),
  ).toBeVisible();
};

export const refreshFromDeploymentUpdateToast = async (page: Page) => {
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
};

export const dismissPostDeployOverlays = async (page: Page) => {
  const whatsNewDialog = page.getByRole("dialog", {
    name: WHATS_NEW_MODAL_TITLE,
  });

  if (await whatsNewDialog.isVisible()) {
    await page.getByRole("button", { name: "Close modal" }).click();
    await expect(whatsNewDialog).toHaveCount(0);
  }

  const notNow = page.getByRole("button", { name: "Not now", exact: true });

  if (await notNow.isVisible()) {
    await notNow.click();
    await expect(deploymentUpdateToast(page)).toHaveCount(0);
  }
};
