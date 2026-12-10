import { beforeEach, describe, expect, it } from "@jest/globals";
import { PublicAuthLayoutPageObject } from "src/components/PublicAuthLayout/PublicAuthLayout.component.po";
import { ABOUT_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { screen } from "test-utils";

jest.mock("src/api/urls");
jest.mock("src/analytics/analytics", () => ({
  trackEvent: jest.fn(),
}));

let po: PublicAuthLayoutPageObject;

describe("PublicAuthLayout", () => {
  beforeEach(() => {
    po = new PublicAuthLayoutPageObject();
  });

  it("labels the main landmark when mainAriaLabel is set", () => {
    po.renderPublicAuthLayout({ mainAriaLabel: ABOUT_PAGE_MAIN_LABEL });

    expect(
      screen.getByRole("main", { name: ABOUT_PAGE_MAIN_LABEL }),
    ).toBeInTheDocument();
  });

  it("omits the main aria-label when omitMainLandmark is true", () => {
    po.renderPublicAuthLayout({
      mainAriaLabel: ABOUT_PAGE_MAIN_LABEL,
      omitMainLandmark: true,
    });

    expect(screen.queryByRole("main")).not.toBeInTheDocument();
    expect(screen.getByText("Public page body")).toBeInTheDocument();
  });
});
