import { beforeEach, describe, expect, it } from "@jest/globals";
import { ContactFormSupportEmailTemplatePO } from "src/components/Email/ContactFormSupportEmailTemplate.po";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";
import { contactFormSupportEmailCopy } from "src/constants/contactFormEmailCopy.constants";
import { emailContactCopy } from "src/constants/emailCopy.constants";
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

    expect(
      screen.getByText(contactFormSupportEmailCopy.categoryLabel),
    ).toHaveClass("font-meta");
    expect(po.documentText()).toContain(
      contactFormCategoryLabel("feature_request"),
    );
    expect(po.documentText()).toContain(contactFormSupportEmailCopy.nameLabel);
    expect(po.documentText()).toContain("wax-head");
    expect(po.documentText()).toContain(
      contactFormSupportEmailCopy.replyToLabel,
    );
    expect(po.documentText()).toContain("wax@example.com");
    expect(po.documentText()).toContain(
      `${contactFormSupportEmailCopy.discogsUserLabel}`,
    );
    expect(po.documentText()).toContain("wax-head (99)");
    expect(po.documentText()).toContain("Add filter presets");
    expect(screen.getByText("wax@example.com")).toHaveClass("font-meta");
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
      contactFormSupportEmailCopy.discogsUserLabel,
    );
    expect(po.documentText()).toContain("wax-head");
    expect(po.documentText()).not.toContain("(99)");
  });

  it("shows an inbound footer hint instead of the public contact prompt", () => {
    po.renderContactFormSupportEmail();

    expect(po.documentText()).toContain(
      emailContactCopy.supportInboundFooterHint,
    );
    expect(po.documentText()).not.toContain(emailContactCopy.contactLead);
  });

  it("omits the Discogs user line when username is not provided", () => {
    po.renderContactFormSupportEmail({
      category: "question",
      message: "How do crates work?",
      name: "guest",
      reporterEmail: "guest@example.com",
    });

    expect(
      screen.queryByText(contactFormSupportEmailCopy.discogsUserLabel, {
        exact: true,
      }),
    ).not.toBeInTheDocument();
  });
});
