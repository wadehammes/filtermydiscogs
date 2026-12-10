import { beforeEach, describe, expect, it } from "@jest/globals";
import { ContactFormSupportEmailTemplatePO } from "src/components/Email/ContactFormSupportEmailTemplate.po";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";
import { contactFormSupportEmailCopy } from "src/constants/contactFormEmailCopy.constants";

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
