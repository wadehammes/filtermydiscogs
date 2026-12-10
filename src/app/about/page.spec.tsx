import { describe, expect, it, jest } from "@jest/globals";
import { ABOUT_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { render, screen } from "test-utils";

jest.mock("src/components/About/AboutClient.component", () => ({
  AboutClient: () => <div data-testid="fmdAboutClient" />,
}));

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/api/urls");
jest.mock("src/analytics/analytics", () => ({
  trackEvent: jest.fn(),
}));

describe("AboutPage", () => {
  it("labels the public about main landmark for screen readers", async () => {
    const { default: AboutPage } = await import("src/app/about/page");

    render(<AboutPage />);

    expect(
      screen.getByRole("main", { name: ABOUT_PAGE_MAIN_LABEL }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("fmdAboutClient")).toBeInTheDocument();
  });
});
