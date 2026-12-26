import { describe, expect, it, jest } from "@jest/globals";
import { CONTACT_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { render, screen } from "test-utils";

jest.mock(
  "src/components/ContactPageClient/ContactPageClient.component",
  () => ({
    ContactPageClient: () => <div data-testid="fmdContactPageClient" />,
  }),
);

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => <footer data-testid="fmdPageFooter" />,
}));

jest.mock("src/api/urls");
jest.mock("src/analytics/analytics", () => ({
  trackEvent: jest.fn(),
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: ({
    children,
    mainAriaLabel,
  }: {
    children: React.ReactNode;
    mainAriaLabel?: string;
  }) => (
    <div data-testid="fmdPublicAuthLayout">
      <main aria-label={mainAriaLabel}>{children}</main>
    </div>
  ),
}));

describe("ContactPage", () => {
  it("exports indexable metadata with a /contact canonical URL", async () => {
    const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.filtermydisco.gs";
    jest.resetModules();
    const { metadata } = await import("src/app/contact/page");

    expect(metadata.alternates?.canonical).toBe(
      "https://www.filtermydisco.gs/contact",
    );

    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
    jest.resetModules();
  });

  it("labels the public contact main landmark for screen readers", async () => {
    const { default: ContactPage } = await import("src/app/contact/page");

    render(<ContactPage />);

    expect(
      screen.getByRole("main", { name: CONTACT_PAGE_MAIN_LABEL }),
    ).toBeInTheDocument();
  });
});
