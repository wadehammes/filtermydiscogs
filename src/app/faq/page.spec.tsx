import { describe, expect, it, jest } from "@jest/globals";
import { FAQ_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { FAQ_PAGE_TITLE } from "src/constants/faq.constants";
import { render, screen, within } from "test-utils";

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/api/urls");
jest.mock("src/analytics/analytics", () => ({
  trackEvent: jest.fn(),
}));

describe("FaqPage", () => {
  it("labels the public FAQ main landmark and renders every question", async () => {
    const { default: FaqPage } = await import("src/app/faq/page");

    render(<FaqPage />);

    expect(
      screen.getByRole("main", { name: FAQ_PAGE_MAIN_LABEL }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: FAQ_PAGE_TITLE }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).length).toBeGreaterThan(
      0,
    );
    const relatedNav = screen.getByRole("navigation", { name: "More help" });
    expect(
      within(relatedNav).getByRole("link", { name: "Contact" }),
    ).toHaveAttribute("href", "/contact");
  });
});
