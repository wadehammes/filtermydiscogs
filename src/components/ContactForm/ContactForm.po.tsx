import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import type { ContactFormProps } from "src/components/ContactForm/ContactForm.component";
import { ContactForm } from "src/components/ContactForm/ContactForm.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import {
  pageObjectApiError,
  pageObjectMockApi,
} from "src/tests/mocks/pageObjectMockedApi";
import { setupDefaultCrateApiMocks } from "src/tests/mocks/setupDefaultCrateApiMocks";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import { render } from "test-utils";

jest.mock("src/api/urls");
jest.mock("src/utils/toast", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

export class ContactFormPageObject extends BasePageObject {
  public testId = "fmdContactForm";

  mockApi = pageObjectMockApi;

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    this.setupMocks();
  }

  setupMocks(): void {
    jest.clearAllMocks();
    setupDefaultCrateApiMocks(this.mockApi);
  }

  mockSubmitSuccess() {
    const submitPublicContactForm = jest.mocked(
      this.mockApi.submitPublicContactForm,
    );
    mockApiResponse(
      true,
      submitPublicContactForm,
      { success: true },
      pageObjectApiError,
    );
    return submitPublicContactForm;
  }

  mockSubmitFailure(message = "Rate limited") {
    const submitPublicContactForm = jest.mocked(
      this.mockApi.submitPublicContactForm,
    );
    mockApiResponse(
      false,
      submitPublicContactForm,
      { success: true },
      new Error(message),
    );
    return submitPublicContactForm;
  }

  mockSubmitUnknownFailure() {
    const submitPublicContactForm = jest.mocked(
      this.mockApi.submitPublicContactForm,
    );
    mockApiResponse(
      false,
      submitPublicContactForm,
      { success: true },
      "network",
    );
    return submitPublicContactForm;
  }

  mockSignedInUserContact() {
    mockApiResponse(
      true,
      jest.mocked(this.mockApi.userContact),
      {
        email: "signed-in@example.com",
        pendingEmail: null,
        emailVerified: true,
        marketingEmailsOptIn: false,
      },
      pageObjectApiError,
    );
  }

  renderContactForm(
    props: Partial<ContactFormProps> = {},
    options: { signedIn?: boolean } = {},
  ) {
    const ui: ReactElement = <ContactForm {...props} />;
    const signedIn = options.signedIn ?? false;

    if (signedIn) {
      render(ui, {
        wrapper: ({ children }) => (
          <TestProviders authInitialState={testAuthenticatedAuthState}>
            {children}
          </TestProviders>
        ),
      });
    } else {
      render(ui);
    }

    return {
      user: userEvent.setup(),
    };
  }
}
