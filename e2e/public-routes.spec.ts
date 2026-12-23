import {
  ABOUT_PAGE_MAIN_LABEL,
  FAQ_PAGE_MAIN_LABEL,
  FOR_AGENTS_PAGE_MAIN_LABEL,
} from "src/constants/accessibilityLabels.constants";
import {
  CONTACT_FORM_PAGE_LEDE_LINES,
  CONTACT_FORM_PAGE_TITLE,
} from "src/constants/contactForm.constants";
import { COOKIE_CONSENT_TITLE } from "src/constants/cookieConsentCopy.constants";
import { FAQ_PAGE_TITLE } from "src/constants/faq.constants";
import { FOR_AGENTS_PAGE_TITLE } from "src/constants/forAgents.constants";
import { SITE_NAME, SITE_TAGLINE } from "src/constants/siteMetadata";
import { expect, test } from "./fixtures/browser.fixture";
import { expectLoginLanding } from "./helpers/authenticatedExpectations";
import { expectLegalPageReady } from "./helpers/publicMarketingPages";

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
    await page.getByRole("link", { name: "Go home" }).click();
    await expectLoginLanding(page);
  });

  test("faq page lists questions and related help links", async ({ page }) => {
    await page.goto("/faq");

    await expect(
      page.getByRole("main", { name: FAQ_PAGE_MAIN_LABEL }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: FAQ_PAGE_TITLE }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: `What is ${SITE_NAME}?`,
      }),
    ).toBeVisible();
    const relatedNav = page.getByRole("navigation", { name: "More help" });
    await relatedNav.getByRole("link", { name: "Legal" }).click();
    await expectLegalPageReady(page);
  });

  test("legal page renders terms and privacy", async ({ page }) => {
    await page.goto("/legal");
    await expectLegalPageReady(page);
    await expect(
      page.getByRole("heading", { name: "Terms of Service" }),
    ).toBeVisible();
  });

  test("cookie consent banner can be dismissed with essential only", async ({
    page,
  }) => {
    await page.goto("/");
    const banner = page.getByTestId("fmdCookieConsentBanner");
    await expect(banner).toBeVisible();
    await expect(
      banner.getByText(COOKIE_CONSENT_TITLE, { exact: true }),
    ).toBeVisible();
    await banner.getByRole("button", { name: "Essential only" }).click();
    await expect(banner).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId("fmdCookieConsentBanner")).toHaveCount(0);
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

  test("for-agents page renders assistant facts and doc links", async ({
    page,
  }) => {
    await page.goto("/for-agents");

    await expect(
      page.getByRole("main", { name: FOR_AGENTS_PAGE_MAIN_LABEL }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: FOR_AGENTS_PAGE_TITLE }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Copy URL" }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "GitHub", exact: true }),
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
