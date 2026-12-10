import { beforeEach, describe, expect, it } from "@jest/globals";

import { screen, waitFor, within } from "@testing-library/react";
import { ContactFormPageObject } from "src/components/ContactForm/ContactForm.po";
import {
  CONTACT_FORM_DISCOGS_USERNAME_LABEL,
  CONTACT_FORM_SUCCESS_TOAST_MESSAGE,
} from "src/constants/contactForm.constants";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { toast } from "src/utils/toast";

let po: ContactFormPageObject;

describe("ContactForm", () => {
  beforeEach(() => {
    po = new ContactFormPageObject();
  });

  it("submits a valid message through the public contact API", async () => {
    const submitSpy = po.mockSubmitSuccess();
    const { user } = po.renderContactForm();
    const form = screen.getByTestId(po.testId);

    await user.click(screen.getByRole("radio", { name: "General" }));
    await user.type(
      screen.getByLabelText(CONTACT_FORM_DISCOGS_USERNAME_LABEL),
      "waxdj",
    );
    await user.type(screen.getByLabelText("Email"), "jamie@example.com");
    await user.type(screen.getByLabelText("Message"), "Hello team");
    await user.click(
      within(form).getByRole("button", { name: "Send message" }),
    );

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith({
        category: "general",
        name: "waxdj",
        email: "jamie@example.com",
        message: "Hello team",
      });
    });
    expect(jest.mocked(toast.success)).toHaveBeenCalledWith(
      CONTACT_FORM_SUCCESS_TOAST_MESSAGE,
    );
  });

  it("when submit is clicked without a topic, shows validation on the topic field", async () => {
    po.mockSubmitSuccess();
    const { user } = po.renderContactForm();
    const form = screen.getByTestId(po.testId);

    await user.type(
      screen.getByLabelText(CONTACT_FORM_DISCOGS_USERNAME_LABEL),
      "waxdj",
    );
    await user.type(screen.getByLabelText("Email"), "jamie@example.com");
    await user.type(screen.getByLabelText("Message"), "Hello team");
    await user.click(
      within(form).getByRole("button", { name: "Send message" }),
    );

    expect(await screen.findByText("Choose a topic")).toBeInTheDocument();
  });

  it("when submit fails with a non-Error rejection, shows a generic error toast", async () => {
    po.mockSubmitUnknownFailure();
    const { user } = po.renderContactForm();
    const form = screen.getByTestId(po.testId);

    await user.click(screen.getByRole("radio", { name: "General" }));
    await user.type(
      screen.getByLabelText(CONTACT_FORM_DISCOGS_USERNAME_LABEL),
      "waxdj",
    );
    await user.type(screen.getByLabelText("Email"), "jamie@example.com");
    await user.type(screen.getByLabelText("Message"), "Hello team");
    await user.click(
      within(form).getByRole("button", { name: "Send message" }),
    );

    await waitFor(() => {
      expect(jest.mocked(toast.error)).toHaveBeenCalledWith(
        "Could not send message",
      );
    });
  });

  it("when submit fails, shows an error toast", async () => {
    po.mockSubmitFailure("Too many requests");
    const { user } = po.renderContactForm();
    const form = screen.getByTestId(po.testId);

    await user.click(screen.getByRole("radio", { name: "General" }));
    await user.type(
      screen.getByLabelText(CONTACT_FORM_DISCOGS_USERNAME_LABEL),
      "waxdj",
    );
    await user.type(screen.getByLabelText("Email"), "jamie@example.com");
    await user.type(screen.getByLabelText("Message"), "Hello team");
    await user.click(
      within(form).getByRole("button", { name: "Send message" }),
    );

    await waitFor(() => {
      expect(jest.mocked(toast.error)).toHaveBeenCalledWith(
        "Too many requests",
      );
    });
  });

  it("when signed in, prefills contact defaults and locks the Discogs username", async () => {
    po.mockSubmitSuccess();
    po.mockSignedInUserContact();
    po.renderContactForm({}, { signedIn: true });

    await waitFor(() => {
      expect(
        screen.getByLabelText(CONTACT_FORM_DISCOGS_USERNAME_LABEL),
      ).toHaveValue(testAuthenticatedAuthState.username);
    });

    expect(
      screen.getByLabelText(CONTACT_FORM_DISCOGS_USERNAME_LABEL),
    ).toHaveAttribute("readonly");

    await waitFor(() => {
      expect(screen.getByLabelText("Email")).toHaveValue(
        "signed-in@example.com",
      );
    });
  });
});
