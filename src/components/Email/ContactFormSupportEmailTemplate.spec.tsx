import { beforeEach, describe, expect, it } from "@jest/globals";
import { ContactFormSupportEmailTemplatePO } from "src/components/Email/ContactFormSupportEmailTemplate.po";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";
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
    });

    expect(po.documentText()).toContain(
      contactFormCategoryLabel("feature_request"),
    );
    expect(po.documentText()).toContain("Add filter presets");
    expect(po.documentText()).toContain("wax-head");
    expect(po.documentText()).toContain("wax@example.com");
    expect(
      screen.queryByText("Topic", { exact: true }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Message", { exact: true }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "wax@example.com" }),
    ).toHaveAttribute("href", "mailto:wax@example.com");
    expect(screen.getByText("Feature idea")).toHaveClass("font-semibold");
    expect(screen.getByText("Add filter presets")).toHaveClass(
      "whitespace-pre-wrap",
    );
  });

  it("shows an inbound footer hint instead of the public contact prompt", () => {
    po.renderContactFormSupportEmail();

    expect(po.documentText()).toContain(
      emailContactCopy.supportInboundFooterHint,
    );
    expect(po.documentText()).not.toContain(emailContactCopy.contactLead);
  });

  it("lists category before message then name and email", () => {
    po.renderContactFormSupportEmail({
      category: "general",
      message: "Hello",
      name: "Jamie",
      reporterEmail: "jamie@example.com",
    });

    const text = po.documentText();
    const categoryAt = text.indexOf(contactFormCategoryLabel("general"));
    const messageAt = text.indexOf("Hello");
    const nameAt = text.indexOf("Jamie");
    const emailAt = text.indexOf("jamie@example.com");
    expect(categoryAt).toBeGreaterThanOrEqual(0);
    expect(categoryAt).toBeLessThan(messageAt);
    expect(messageAt).toBeLessThan(nameAt);
    expect(nameAt).toBeLessThan(emailAt);
  });
});
