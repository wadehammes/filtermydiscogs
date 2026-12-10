import { beforeEach, describe, expect, it } from "@jest/globals";
import { ContactFormSupportEmailTemplatePO } from "src/components/Email/ContactFormSupportEmailTemplate.po";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";
import { contactFormSupportEmailCopy } from "src/constants/contactFormEmailCopy.constants";
import { screen } from "test-utils";

describe("ContactFormSupportEmailTemplate", () => {
  let po: ContactFormSupportEmailTemplatePO;

  beforeEach(() => {
    po = new ContactFormSupportEmailTemplatePO();
  });

  it("renders support inbox copy with shared email chrome", () => {
    po.renderContactFormSupportEmail({
      category: "feature_request",
      message: "Add filter presets",
      name: "wax-head",
      reporterEmail: "wax@example.com",
      username: "wax-head",
      discogsUserId: "99",
    });

    expect(po.documentText()).toContain(
      `${contactFormSupportEmailCopy.categoryLabel}: ${contactFormCategoryLabel("feature_request")}`,
    );
    expect(po.documentText()).toContain(
      `${contactFormSupportEmailCopy.nameLabel}: wax-head`,
    );
    expect(po.documentText()).toContain(
      `${contactFormSupportEmailCopy.replyToLabel}: wax@example.com`,
    );
    expect(po.documentText()).toContain(
      `${contactFormSupportEmailCopy.discogsUserLabel}: wax-head (99)`,
    );
    expect(po.documentText()).toContain("Add filter presets");
  });

  it("renders username without a Discogs user id segment", () => {
    po.renderContactFormSupportEmail({
      category: "general",
      message: "Hi",
      name: "wax-head",
      reporterEmail: "wax@example.com",
      username: "wax-head",
    });

    expect(po.documentText()).toContain(
      `${contactFormSupportEmailCopy.discogsUserLabel}: wax-head`,
    );
    expect(po.documentText()).not.toContain("(99)");
  });

  it("shows a mailto contact line when contactEmail is set", () => {
    po.renderContactFormSupportEmail({
      contactEmail: "noise@filtermydisco.gs",
    });

    expect(
      screen.getByRole("link", { name: "noise@filtermydisco.gs" }),
    ).toHaveAttribute("href", "mailto:noise@filtermydisco.gs");
  });

  it("omits the Discogs user line when username is not provided", () => {
    po.renderContactFormSupportEmail({
      category: "question",
      message: "How do crates work?",
      name: "guest",
      reporterEmail: "guest@example.com",
    });

    expect(po.documentText()).not.toContain(
      `${contactFormSupportEmailCopy.discogsUserLabel}:`,
    );
  });
});
