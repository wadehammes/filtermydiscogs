import { ContactFormReceivedEmailTemplate } from "src/components/Email/ContactFormReceivedEmailTemplate.component";
import { definedProps } from "src/utils/definedProps";
import { render } from "test-utils";

jest.mock("react-email", () =>
  jest.requireActual("src/tests/mocks/reactEmail.mock"),
);

const normalizeWhitespace = (value: string) =>
  value.replace(/\s+/g, " ").trim();

export class ContactFormReceivedEmailTemplatePO {
  renderContactFormReceivedEmail(name = "crate-digger", contactEmail?: string) {
    return render(
      <ContactFormReceivedEmailTemplate
        {...definedProps({
          baseUrl: "https://www.filtermydisco.gs",
          name,
          ...(contactEmail ? { contactEmail } : {}),
        })}
      />,
    );
  }

  documentText() {
    return normalizeWhitespace(document.body.textContent ?? "");
  }
}
