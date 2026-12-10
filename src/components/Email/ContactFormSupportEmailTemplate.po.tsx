import { ContactFormSupportEmailTemplate } from "src/components/Email/ContactFormSupportEmailTemplate.component";
import type { ContactFormCategory } from "src/constants/contactForm.constants";
import { definedProps } from "src/utils/definedProps";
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
      contactEmail?: string;
      discogsUserId?: string;
      message?: string;
      name?: string;
      reporterEmail?: string;
      username?: string;
    } = {},
  ) {
    return render(
      <ContactFormSupportEmailTemplate
        baseUrl="https://www.filtermydisco.gs"
        category={overrides.category ?? "feature_request"}
        message={overrides.message ?? "Add bulk edit for tags"}
        name={overrides.name ?? "wax-head"}
        reporterEmail={overrides.reporterEmail ?? "wax@example.com"}
        {...definedProps({
          contactEmail: overrides.contactEmail,
          discogsUserId: overrides.discogsUserId,
          ...("username" in overrides ? { username: overrides.username } : {}),
        })}
      />,
    );
  }

  documentText() {
    return normalizeWhitespace(document.body.textContent ?? "");
  }
}
