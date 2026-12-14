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

describe("LegalPage", () => {
  it("exports indexable metadata with a /legal canonical URL", async () => {
    const { metadata } = await import("src/app/legal/page");

    expect(metadata.alternates?.canonical).toBe(
      "https://www.filtermydisco.gs/legal",
    );
  });

  it("renders legal page content inside the public auth layout", async () => {
    const { default: LegalPage } = await import("src/app/legal/page");

    render(<LegalPage />);

    expect(screen.getByTestId("fmdLegalPageContent")).toBeInTheDocument();
  });
});
