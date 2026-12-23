import { describe, expect, it, jest } from "@jest/globals";
import { FOR_AGENTS_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { render, screen } from "test-utils";

jest.mock("src/components/ForAgents/ForAgentsPageContent.server", () => ({
  ForAgentsPageContent: () => <div data-testid="fmdForAgentsPageContent" />,
}));

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/api/urls");
jest.mock("src/analytics/analytics", () => ({
  trackEvent: jest.fn(),
}));

describe("ForAgentsPage", () => {
  it("labels the public for-agents main landmark for screen readers", async () => {
    const { default: ForAgentsPage } = await import("src/app/for-agents/page");

    render(<ForAgentsPage />);

    expect(
      screen.getByRole("main", { name: FOR_AGENTS_PAGE_MAIN_LABEL }),
    ).toBeInTheDocument();
  });
});
