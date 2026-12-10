import { ContactFormSupportEmailTemplate } from "src/components/Email/ContactFormSupportEmailTemplate.component";
import type { ContactFormCategory } from "src/constants/contactForm.constants";
import { render } from "test-utils";

jest.mock("react-email", () =>
  jest.requireActual("src/tests/mocks/reactEmail.mock"),
);

const normalizeWhitespace = (value: string) =>
  value.replace(/\s+/g, " ").trim();

export class ContactFormSupportEmailTemplatePO {
  renderContactFormSupportEmail(
    overrides: {
      category?: ContactFormCategory;
      message?: string;
      name?: string;
      reporterEmail?: string;
    } = {},
  ) {
    return render(
      <ContactFormSupportEmailTemplate
        baseUrl="https://www.filtermydisco.gs"
        category={overrides.category ?? "feature_request"}
        message={overrides.message ?? "Add bulk edit for tags"}
        name={overrides.name ?? "wax-head"}
        reporterEmail={overrides.reporterEmail ?? "wax@example.com"}
      />,
    );
  }

  documentText() {
    return normalizeWhitespace(document.body.textContent ?? "");
  }
}
