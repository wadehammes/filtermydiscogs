import { beforeEach, describe, expect, it } from "@jest/globals";
import { ContactFormReceivedEmailTemplatePO } from "src/components/Email/ContactFormReceivedEmailTemplate.po";
import { contactFormReceivedEmailCopy } from "src/constants/contactFormEmailCopy.constants";
import { emailContactCopy } from "src/constants/emailCopy.constants";
import { screen } from "test-utils";

describe("ContactFormReceivedEmailTemplate", () => {
  let po: ContactFormReceivedEmailTemplatePO;

  beforeEach(() => {
    po = new ContactFormReceivedEmailTemplatePO();
  });

  it("renders receipt copy with shared email chrome", () => {
    po.renderContactFormReceivedEmail("crate-digger");

    expect(po.documentText()).toContain(
      contactFormReceivedEmailCopy.greeting("crate-digger"),
    );
    expect(po.documentText()).toContain(contactFormReceivedEmailCopy.body);
    expect(po.documentText()).toContain(contactFormReceivedEmailCopy.footnote);
    expect(screen.getByTestId("email-img")).toHaveAttribute(
      "data-src",
      "https://www.filtermydisco.gs/email-icon.png",
    );
  });

  it("shows a mailto contact line when contactEmail is set", () => {
    po.renderContactFormReceivedEmail("crate-digger", "noise@filtermydisco.gs");

    expect(po.documentText()).toContain(emailContactCopy.contactLead);
    expect(
      screen.getByRole("link", { name: "noise@filtermydisco.gs" }),
    ).toHaveAttribute("href", "mailto:noise@filtermydisco.gs");
  });
});
