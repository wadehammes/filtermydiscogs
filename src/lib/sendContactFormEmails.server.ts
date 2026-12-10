import "server-only";

import { ABOUT_SUPPORT_EMAIL } from "src/constants/about.constants";
import {
  renderContactFormReceivedEmail,
  renderContactFormSupportEmail,
} from "src/lib/renderContactFormEmails.server";
import {
  getResendClient,
  getResendFromEmail,
  reportResendNotConfiguredOnce,
  sendResendEmail,
} from "src/lib/resend.server";
import type { PublicContactFormBody } from "src/lib/validation/contactForm.schemas";
import { definedProps } from "src/utils/definedProps";

export type SendContactFormEmailsInput = PublicContactFormBody & {
  username?: string;
  discogsUserId?: string;
};

export const sendContactFormEmails = async (
  input: SendContactFormEmailsInput,
): Promise<void> => {
  const resend = getResendClient();
  const from = getResendFromEmail();

  if (!(resend && from)) {
    reportResendNotConfiguredOnce({
      area: "contact_form_email",
      kind: "resend_not_configured",
      message:
        "Contact form notification skipped: RESEND_API_KEY or RESEND_FROM_EMAIL missing",
    });
    return;
  }

  const reporterEmail = input.email.trim();
  const supportEmail = ABOUT_SUPPORT_EMAIL;

  const [supportRendered, receivedRendered] = await Promise.all([
    renderContactFormSupportEmail({
      category: input.category,
      message: input.message,
      name: input.name,
      reporterEmail,
      ...definedProps({
        username: input.username,
        discogsUserId: input.discogsUserId,
      }),
    }),
    renderContactFormReceivedEmail({
      name: input.name,
    }),
  ]);

  await sendResendEmail(resend, {
    from,
    to: supportEmail,
    subject: supportRendered.subject,
    text: supportRendered.text,
    html: supportRendered.html,
    replyTo: reporterEmail,
  });

  await sendResendEmail(resend, {
    from,
    to: reporterEmail,
    subject: receivedRendered.subject,
    text: receivedRendered.text,
    html: receivedRendered.html,
  });
};
