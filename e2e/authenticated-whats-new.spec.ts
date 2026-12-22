import {
  WHATS_NEW_MODAL_TITLE,
  WHATS_NEW_NAV_LABEL,
} from "src/constants/whatsNew.constants";
import { E2E_TAG_DESKTOP_ONLY } from "./e2eProjectTags.constants";
import { expect, test } from "./fixtures/msw.fixture";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";
import { openUserMenu } from "./helpers/userMenu";

test.describe("authenticated what's new (MSW)", () => {
  test("user menu opens the What's New dialog", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await openUserMenu(page);
    await page.getByRole("menuitem", { name: WHATS_NEW_NAV_LABEL }).click();
    await expect(
      page.getByRole("dialog", { name: WHATS_NEW_MODAL_TITLE }),
    ).toBeVisible();
  });

  test("whatsnew query param opens the dialog on collection", async ({
    page,
  }) => {
    await gotoReleasesWorkspace(page);
    await page.goto("/collection?whatsnew=1");
    await expect(
      page.getByRole("dialog", { name: WHATS_NEW_MODAL_TITLE }),
    ).toBeVisible({ timeout: 30_000 });
  });
});
