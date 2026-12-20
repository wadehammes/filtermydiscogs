import { beforeEach, describe, expect, it } from "@jest/globals";
import { SupportProjectNavLinkPageObject } from "src/components/SupportProjectNavLink/SupportProjectNavLink.po";
import {
  SUPPORT_PROJECT_ABOUT_PATH,
  SUPPORT_PROJECT_NAV_LABEL,
} from "src/constants/supportProjectToast.constants";
import { screen } from "test-utils";

let po: SupportProjectNavLinkPageObject;

describe("SupportProjectNavLink", () => {
  beforeEach(() => {
    po = new SupportProjectNavLinkPageObject();
  });

  it("links to Settings support for signed-in nav", () => {
    po.renderSupportProjectNavLink({ children: SUPPORT_PROJECT_NAV_LABEL });

    expect(
      screen.getByRole("link", { name: SUPPORT_PROJECT_NAV_LABEL }),
    ).toHaveAttribute("href", "/settings?section=support");
  });

  it("links to about support when donatePath is public", () => {
    po.renderSupportProjectNavLink({
      children: SUPPORT_PROJECT_NAV_LABEL,
      donatePath: SUPPORT_PROJECT_ABOUT_PATH,
    });

    expect(
      screen.getByRole("link", { name: SUPPORT_PROJECT_NAV_LABEL }),
    ).toHaveAttribute("href", SUPPORT_PROJECT_ABOUT_PATH);
  });
});
