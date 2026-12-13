import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { UserActionsPageObject } from "src/components/StickyHeaderBar/UserActions.po";
import { CONTACT_NAV_LABEL } from "src/constants/contactForm.constants";
import { SUBMIT_BUG_REPORT_NAV_LABEL } from "src/constants/sentryUserFeedback.constants";
import { SUPPORT_PROJECT_NAV_LABEL } from "src/constants/supportProjectToast.constants";
import { WHATS_NEW_NAV_LABEL } from "src/constants/whatsNew.constants";
import { expectPortaledPopupAttachedToBody } from "src/tests/filterControlTestHelpers";
import { screen, waitFor } from "test-utils";

let po: UserActionsPageObject;

const openUserMenu = async () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  await user.click(screen.getByRole("button", { name: po.username }));

  await waitFor(() => {
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  return user;
};

describe("UserActions", () => {
  beforeEach(() => {
    po = new UserActionsPageObject();
  });

  it("renders username trigger on desktop", () => {
    po.renderUserActions({ variant: "desktop" });

    expect(
      screen.getByRole("button", { name: po.username }),
    ).toBeInTheDocument();
  });

  it("renders a circular avatar fallback when no Discogs avatar is available", () => {
    po.renderUserActions({ variant: "desktop" });

    expect(screen.getByText("T")).toBeInTheDocument();
  });

  it("opens menu with navigation links and logout", async () => {
    po.renderUserActions({ variant: "desktop" });

    await openUserMenu();

    expect(screen.getByRole("menuitem", { name: "Settings" })).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(screen.getByRole("menuitem", { name: "About" })).toHaveAttribute(
      "href",
      "/about",
    );
    expect(
      screen.getByRole("menuitem", { name: CONTACT_NAV_LABEL }),
    ).toHaveAttribute("href", "/contact");
    expect(
      screen.getByRole("menuitem", { name: WHATS_NEW_NAV_LABEL }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: SUPPORT_PROJECT_NAV_LABEL }),
    ).toHaveAttribute("href", "/about#support");
    expect(
      screen.getByRole("menuitem", { name: "Logout" }),
    ).toBeInTheDocument();
  });

  it("portals the user menu to document.body", async () => {
    po.renderUserActions({ variant: "desktop" });

    await openUserMenu();

    expectPortaledPopupAttachedToBody(screen.getByRole("menu"));
  });

  it("when What's New is chosen, opens the release dialog", async () => {
    po.renderUserActions({ variant: "desktop" });

    const user = await openUserMenu();

    await user.click(
      screen.getByRole("menuitem", { name: WHATS_NEW_NAV_LABEL }),
    );

    expect(po.mockOpenWhatsNewDialog).toHaveBeenCalledTimes(1);
  });

  it("when Logout is chosen, starts sign-out", async () => {
    po.renderUserActions({ variant: "desktop" });

    const user = await openUserMenu();

    await user.click(screen.getByRole("menuitem", { name: "Logout" }));

    await waitFor(() => {
      expect(po.mockApi.logout).toHaveBeenCalled();
    });
  });

  it("when Submit bug report is hidden, omits that menu item", async () => {
    po.renderUserActions({
      variant: "desktop",
      showSubmitBugReport: false,
    });

    await openUserMenu();

    expect(
      screen.queryByRole("menuitem", { name: SUBMIT_BUG_REPORT_NAV_LABEL }),
    ).not.toBeInTheDocument();
  });

  it("when Submit bug report is shown, opens user feedback", async () => {
    const onSubmitBugReport = jest.fn();
    po.renderUserActions({
      variant: "desktop",
      showSubmitBugReport: true,
      onSubmitBugReport,
    });

    const user = await openUserMenu();

    await user.click(
      screen.getByRole("menuitem", { name: SUBMIT_BUG_REPORT_NAV_LABEL }),
    );

    expect(onSubmitBugReport).toHaveBeenCalledTimes(1);
  });

  it("opens theme submenu with palette options", async () => {
    po.renderUserActions({ variant: "desktop" });

    const user = await openUserMenu();

    await user.click(screen.getByRole("menuitem", { name: /Theme/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("menuitemradio", { name: "Dark", hidden: true }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole("menuitemradio", { name: "System", hidden: true }),
    ).toBeInTheDocument();
  });
});
