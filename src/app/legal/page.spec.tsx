import { describe, expect, it, jest } from "@jest/globals";
import { render, screen } from "test-utils";

jest.mock("src/components/Legal/LegalPageContent.server", () => ({
  LegalPageContent: () => <div data-testid="fmdLegalPageContent" />,
}));

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/api/urls");
jest.mock("src/analytics/analytics", () => ({
  trackEvent: jest.fn(),
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="fmdPublicAuthLayout">{children}</div>
  ),
}));

describe("LegalPage", () => {
  it("exports indexable metadata with a /legal canonical URL", async () => {
    const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.filtermydisco.gs";
    jest.resetModules();
    const { metadata } = await import("src/app/legal/page");

    expect(metadata.alternates?.canonical).toBe(
      "https://www.filtermydisco.gs/legal",
    );

    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
    jest.resetModules();
  });

  it("renders legal page content inside the public auth layout", async () => {
    const { default: LegalPage } = await import("src/app/legal/page");

    render(<LegalPage />);

    expect(screen.getByTestId("fmdLegalPageContent")).toBeInTheDocument();
  });
});
