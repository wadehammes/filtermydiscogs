import { expect } from "@playwright/test";
import { CRATE_DETAIL_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { E2E_DEFAULT_CRATE_ID } from "src/tests/msw/e2eSession.constants";
import { E2E_TAG_DESKTOP_ONLY } from "./e2eProjectTags.constants";
import { test } from "./fixtures/msw.fixture";
import { expectNotOnLogin } from "./helpers/authenticatedExpectations";
import {
  clickFirstAddSectionOnCrateDetail,
  confirmRemoveCrateSection,
  expectCrateLayoutMigrationToastHidden,
  waitForCrateLayoutPutResponse,
} from "./helpers/crateLayoutSection";

test.describe("authenticated crate layout sections (MSW)", () => {
  test("adds a section, persists on blur, removes without layout migration errors", {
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

    await clickFirstAddSectionOnCrateDetail(page);
    const sectionInput = page.getByLabel("Section label");
    await expect(sectionInput).toHaveValue("New section");

    const layoutPut = waitForCrateLayoutPutResponse(page);
    await sectionInput.blur();
    const saveResponse = await layoutPut;
    expect(saveResponse.status()).toBe(200);
    await expectCrateLayoutMigrationToastHidden(page);

    await confirmRemoveCrateSection(page, "New section", {
      waitForLayoutSave: true,
    });
    await expect(
      page.getByRole("button", { name: "Remove section New section" }),
    ).toHaveCount(0);
  });
});
