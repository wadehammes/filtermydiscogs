import { ABOUT_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import {
  CONTACT_FORM_PAGE_LEDE_LINES,
  CONTACT_FORM_PAGE_TITLE,
} from "src/constants/contactForm.constants";
import { SITE_TAGLINE } from "src/constants/siteMetadata";
import { expect, test } from "./fixtures/browser.fixture";
import { expectLoginLanding } from "./helpers/authenticatedExpectations";

test.describe("public routes", () => {
  test("home responds without a server error", async ({ page }) => {
    const response = await page.goto("/");

    expect(response?.ok()).toBe(true);
    await expectLoginLanding(page);
  });

  test("unknown URLs render the not-found page", async ({ page }) => {
    const response = await page.goto("/no-such-route-for-e2e");

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Go home" })).toBeVisible();
  });

  test("contact page renders the contact shell", async ({ page }) => {
    await page.goto("/contact");

    await expect(
      page.getByRole("heading", {
        exact: true,
        level: 1,
        name: CONTACT_FORM_PAGE_TITLE,
      }),
    ).toBeVisible();
    const contactLede = page.getByRole("heading", { level: 2 });
    await expect(contactLede).toBeVisible();
    for (const line of CONTACT_FORM_PAGE_LEDE_LINES) {
      await expect(contactLede).toContainText(line);
    }
    await expect(page.getByTestId("fmdContactForm")).toBeVisible();
    await expect(page.getByTestId("fmdContactFormLoginGate")).toBeVisible();
    const contactLoginGate = page.getByTestId("fmdContactFormLoginGate");
    await expect(
      contactLoginGate.locator('button[aria-label="Connect with Discogs"]'),
    ).toBeVisible();
  });

  test("about page renders the bento layout", async ({ page }) => {
    await page.goto("/about");

    await expect(
      page.getByRole("main", { name: ABOUT_PAGE_MAIN_LABEL }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: SITE_TAGLINE,
      }),
    ).toBeVisible();
  });
});
