import { expect, type Locator, type Page } from "@playwright/test";
import { WHATS_NEW_MODAL_TITLE } from "src/constants/whatsNew.constants";

const PENDING_FILTERS_RESTORE_TOAST_TITLE = "Resume previous session?";

const actionToastWithTitle = (page: Page, title: string): Locator =>
  page.locator(".fmd-action-toast").filter({
    has: page.getByText(title, { exact: true }),
  });

export const deploymentUpdateToast = (page: Page) =>
  actionToastWithTitle(page, "Update available");

export const expectDeploymentUpdateToast = async (page: Page) => {
  const toast = deploymentUpdateToast(page);
  await expect(toast).toBeVisible({ timeout: 30_000 });
  await expect(
    toast.getByRole("button", { name: "Refresh", exact: true }),
  ).toBeVisible();
};

export const refreshFromDeploymentUpdateToast = async (page: Page) => {
  await deploymentUpdateToast(page)
    .getByRole("button", { name: "Refresh", exact: true })
    .click();
};

export const dismissDeploymentUpdateWithoutRefresh = async (page: Page) => {
  const toast = deploymentUpdateToast(page);
  await toast.getByRole("button", { name: "Not now", exact: true }).click();
  await expect(toast).toBeHidden({ timeout: 15_000 });
};

export const triggerE2eBuildVersionRefetch = async (page: Page) => {
  await page.evaluate(() => {
    const doc = document;
    const defineVisibility = (value: DocumentVisibilityState) => {
      Object.defineProperty(doc, "visibilityState", {
        configurable: true,
        get: () => value,
      });
    };
    defineVisibility("hidden");
    doc.dispatchEvent(new Event("visibilitychange"));
    defineVisibility("visible");
    doc.dispatchEvent(new Event("visibilitychange"));
  });
};

const dismissPersistentActionToast = async (page: Page, title: string) => {
  const toast = actionToastWithTitle(page, title);

  if (!(await toast.isVisible())) {
    return;
  }

  await toast.getByRole("button", { name: "Not now", exact: true }).click();
  await expect(toast).toBeHidden({ timeout: 15_000 });
};

export const dismissPostDeployOverlays = async (page: Page) => {
  const whatsNewDialog = page.getByRole("dialog", {
    name: WHATS_NEW_MODAL_TITLE,
  });

  if (await whatsNewDialog.isVisible()) {
    await page.getByRole("button", { name: "Close modal" }).click();
    await expect(whatsNewDialog).toHaveCount(0);
  }

  await dismissPersistentActionToast(page, PENDING_FILTERS_RESTORE_TOAST_TITLE);
  await dismissPersistentActionToast(page, "Update available");
};
