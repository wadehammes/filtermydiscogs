import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { ContactPageClientPageObject } from "src/components/ContactPageClient/ContactPageClient.po";
import {
  CONTACT_FORM_LOGIN_GATE_LEDE,
  CONTACT_FORM_PAGE_LEDE_LINES,
} from "src/constants/contactForm.constants";
import { SUBMIT_BUG_REPORT_NAV_LABEL } from "src/constants/sentryUserFeedback.constants";
import { screen } from "test-utils";

let po: ContactPageClientPageObject;

describe("ContactPageClient", () => {
  beforeEach(() => {
    po = new ContactPageClientPageObject();
  });

  it("renders the contact page layout", () => {
    po.renderContactPageClient({ signedIn: true });
    expect(screen.getByTestId("fmdContactPage")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Contact" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("fmdContactForm")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    for (const line of CONTACT_FORM_PAGE_LEDE_LINES) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
    expect(
      screen.getByRole("heading", { level: 3, name: "FAQ" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "GitHub" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Report a bug" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: SUBMIT_BUG_REPORT_NAV_LABEL }),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("fmdContactFormLoginGate"),
    ).not.toBeInTheDocument();
  });

  it("when signed out, overlays the form with a Discogs connect prompt", () => {
    po.renderContactPageClient();

    expect(screen.getByTestId("fmdContactForm")).toBeInTheDocument();
    expect(screen.getByTestId("fmdContactFormLoginGate")).toBeInTheDocument();
    expect(screen.getByText(CONTACT_FORM_LOGIN_GATE_LEDE)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Connect with Discogs" }),
    ).toBeInTheDocument();
  });

  it("opens the bug report flow from the bugs tile", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const submitBugReportSpy = po.mockSubmitBugReport();
    po.renderContactPageClient({ signedIn: true });

    await user.click(
      screen.getByRole("button", { name: SUBMIT_BUG_REPORT_NAV_LABEL }),
    );

    expect(submitBugReportSpy).toHaveBeenCalledTimes(1);
  });

  it("renders internal and external sidebar links", () => {
    po.renderContactPageClient({ signedIn: true });

    expect(screen.getByRole("link", { name: "Read the FAQ" })).toHaveAttribute(
      "href",
      "/faq",
    );
    expect(
      screen.getByRole("link", { name: "Terms and privacy" }),
    ).toHaveAttribute("href", "/legal");
    expect(
      screen.getByRole("link", { name: "Support the app" }),
    ).toHaveAttribute("href", "/about#support");
    expect(screen.getByRole("link", { name: "Issues" })).toHaveAttribute(
      "href",
      expect.stringContaining("github.com"),
    );
    expect(
      screen.getByRole("link", { name: "Email us directly" }),
    ).toHaveAttribute("href", expect.stringContaining("mailto:"));
    expect(screen.getByRole("link", { name: "Discussions" })).toHaveAttribute(
      "target",
      "_blank",
    );
  });
});
