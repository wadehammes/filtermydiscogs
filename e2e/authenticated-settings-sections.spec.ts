import { expect, test } from "./fixtures/msw.fixture";
import { expectE2eSettingsPageReady } from "./helpers/authenticatedExpectations";
import { dismissPostDeployOverlays } from "./helpers/deploymentUpdateToast";

test.describe("authenticated settings sections (MSW)", () => {
  test("appearance theme switch updates the document theme", async ({
    page,
  }) => {
    await page.goto("/settings?section=appearance");
    await expectE2eSettingsPageReady(page);
    await dismissPostDeployOverlays(page);

    await page.getByRole("combobox", { name: "Theme" }).click();
    await page.getByRole("option", { name: "Light", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(
      page.getByText("Preferences saved", { exact: true }),
    ).toBeVisible({ timeout: 15_000 });
  });

  test("filters section shows the empty saved views copy", async ({ page }) => {
    await page.goto("/settings?section=filters");
    await expectE2eSettingsPageReady(page);
    await dismissPostDeployOverlays(page);
    await expect(
      page.getByRole("heading", { level: 2, name: "Filters" }),
    ).toBeVisible();
    await expect(page.getByText("No saved views yet.")).toBeVisible();
  });

  test("account section shows the signed-in email field", async ({ page }) => {
    await page.goto("/settings?section=account");
    await expectE2eSettingsPageReady(page);
    await dismissPostDeployOverlays(page);
    await expect(
      page.getByRole("heading", { level: 2, name: "Account" }),
    ).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Email" })).toBeVisible();
  });
});
