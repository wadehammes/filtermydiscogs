import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { ContactPageClientPageObject } from "src/components/ContactPageClient/ContactPageClient.po";
import {
  CONTACT_FORM_LOGIN_GATE_LEDE,
  CONTACT_FORM_PAGE_LEDE_LINES,
} from "src/constants/contactForm.constants";
import { SUBMIT_BUG_REPORT_NAV_LABEL } from "src/constants/sentryUserFeedback.constants";
import { setWindowLocation } from "src/tests/mocks/mockWindowLocation";
import { screen } from "test-utils";

jest.mock("src/constants/contactPageLinks.constants", () => {
  const actual = jest.requireActual<
    typeof import("src/constants/contactPageLinks.constants")
  >("src/constants/contactPageLinks.constants");

  return {
    ...actual,
    CONTACT_PAGE_LINK_TILES: [
      ...actual.CONTACT_PAGE_LINK_TILES,
      {
        id: "coverage",
        eyebrow: "Test",
        title: "Test",
        body: "Test",
        links: [{ label: "Unreachable link" }],
      },
    ],
  };
});

let po: ContactPageClientPageObject;

describe("ContactPageClient", () => {
  beforeEach(() => {
    po = new ContactPageClientPageObject();
  });

  it("renders the contact page layout", () => {
    po.renderContactPageClient({ signedIn: true });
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

  it("when signed out, overlays the form with a Discogs connect prompt", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    let locationHref = "http://localhost/contact";
    const originalHrefDescriptor = Object.getOwnPropertyDescriptor(
      window.location,
      "href",
    );

    try {
      Object.defineProperty(window.location, "href", {
        configurable: true,
        get() {
          return locationHref;
        },
        set(value: string) {
          locationHref = value;
        },
      });
    } catch {
      return;
    }

    setWindowLocation("http://localhost/contact");
    po.renderContactPageClient();

    expect(screen.getByTestId("fmdContactForm")).toBeInTheDocument();
    expect(screen.getByTestId("fmdContactFormLoginGate")).toBeInTheDocument();
    expect(screen.getByText(CONTACT_FORM_LOGIN_GATE_LEDE)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Connect with Discogs" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Connect with Discogs" }),
    );

    expect(locationHref).toBe("/api/auth/discogs?returnTo=%2Fcontact");

    if (originalHrefDescriptor) {
      Object.defineProperty(window.location, "href", originalHrefDescriptor);
    }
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
