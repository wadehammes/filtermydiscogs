import { expect, type Page } from "@playwright/test";
import {
  expectE2eCollectionLoaded,
  expectNotOnLogin,
} from "./authenticatedExpectations";
import { dismissPostDeployOverlays } from "./deploymentUpdateToast";

export type GotoReleasesWorkspaceOptions = {
  dismissPostDeployOverlays?: boolean;
};

export const gotoReleasesWorkspace = async (
  page: Page,
  options: GotoReleasesWorkspaceOptions = {},
) => {
  const shouldDismissPostDeployOverlays =
    options.dismissPostDeployOverlays ?? true;

  await page.goto("/collection", { waitUntil: "load" });
  await expect(page).toHaveURL(/\/collection/, { timeout: 60_000 });
  await expectNotOnLogin(page);
  await expectE2eCollectionLoaded(page);

  if (shouldDismissPostDeployOverlays) {
    await dismissPostDeployOverlays(page);
  }
};
