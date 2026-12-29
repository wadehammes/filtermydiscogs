import { expect, type Page } from "@playwright/test";
import { E2E_NAVIGATION_TIMEOUT_MS } from "../e2eTimeouts.constants";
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

  await page.goto("/collection", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/collection/, {
    timeout: E2E_NAVIGATION_TIMEOUT_MS,
  });
  await expectNotOnLogin(page);
  await expectE2eCollectionLoaded(page);

  if (shouldDismissPostDeployOverlays) {
    await dismissPostDeployOverlays(page);
  }
};
