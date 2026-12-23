import { describe, expect, it, jest } from "@jest/globals";
import { FOR_AGENTS_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { FOR_AGENTS_PAGE_TITLE } from "src/constants/forAgents.constants";
import { render, screen } from "test-utils";

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/api/urls");
jest.mock("src/analytics/analytics", () => ({
  trackEvent: jest.fn(),
}));

describe("ForAgentsPage", () => {
  it("renders the for-agents shell and page content", async () => {
    const { default: ForAgentsPage } = await import("src/app/for-agents/page");

    render(<ForAgentsPage />);

    expect(
      screen.getByRole("main", { name: FOR_AGENTS_PAGE_MAIN_LABEL }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: FOR_AGENTS_PAGE_TITLE }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("fmdForAgents")).toBeInTheDocument();
  });
});
