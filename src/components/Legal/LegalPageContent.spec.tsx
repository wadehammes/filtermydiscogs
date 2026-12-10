import { describe, expect, it } from "@jest/globals";
import { LegalPageContent } from "src/components/Legal/LegalPageContent.server";
import { LEGAL_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { render, screen } from "test-utils";

jest.mock("src/components/Legal/LegalDataManagementActions.client", () => ({
  LegalDataManagementActions: () => null,
}));

describe("LegalPageContent", () => {
  it("exposes a labelled main landmark for terms and privacy", () => {
    render(<LegalPageContent />);

    expect(screen.getByTestId("fmdLegal")).toHaveAttribute(
      "aria-labelledby",
      "legal-page-title",
    );
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: LEGAL_PAGE_MAIN_LABEL,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Terms of Service" }),
    ).toHaveProperty("tagName", "H2");
  });
});
