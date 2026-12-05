import { expect } from "@playwright/test";
import { CRATE_DETAIL_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import {
  E2E_ALBUM_ONE,
  E2E_DEFAULT_CRATE_ID,
} from "src/tests/msw/e2eSession.constants";
import { E2E_TAG_DESKTOP_ONLY } from "./e2eProjectTags.constants";
import { test } from "./fixtures/msw.fixture";
import { expectNotOnLogin } from "./helpers/authenticatedExpectations";
import {
  enableGigPackingInEditDialog,
  markReleasePackedOnCrateDetail,
  openCrateEditDialogFromDetail,
} from "./helpers/cratePacking";

test.describe("authenticated crate gig packing (MSW)", () => {
  test("enables packing and marks a release packed on crate detail", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await page.goto(`/crates/${E2E_DEFAULT_CRATE_ID}`);

    await expect(page).toHaveURL(new RegExp(`/crates/${E2E_DEFAULT_CRATE_ID}`));
    await expectNotOnLogin(page);
    await expect(
      page.getByRole("main", { name: CRATE_DETAIL_MAIN_LABEL }),
    ).toBeVisible({
      timeout: 30_000,
    });

    await openCrateEditDialogFromDetail(page);
    await enableGigPackingInEditDialog(page);
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByTestId("fmdEditCrateDialog")).not.toBeVisible();

    await markReleasePackedOnCrateDetail(page, E2E_ALBUM_ONE);
  });
});
