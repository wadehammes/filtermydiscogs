import "server-only";

import { ContactFormReceivedEmailTemplate } from "src/components/Email/ContactFormReceivedEmailTemplate.component";
import { ContactFormSupportEmailTemplate } from "src/components/Email/ContactFormSupportEmailTemplate.component";
import type { ContactFormCategory } from "src/constants/contactForm.constants";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";
import {
  CONTACT_FORM_RECEIVED_EMAIL_SUBJECT,
  CONTACT_FORM_SUPPORT_EMAIL_SUBJECT_PREFIX,
} from "src/constants/contactFormEmailCopy.constants";
import { getEmailBaseUrl } from "src/lib/emailConstants";
import { renderTransactionalEmail } from "src/lib/renderTransactionalEmail.server";
import { getResendReplyTo } from "src/lib/resend.server";
import { definedProps } from "src/utils/definedProps";

export type RenderContactFormReceivedEmailInput = {
  name: string;
};

export const renderContactFormReceivedEmail = async (
  input: RenderContactFormReceivedEmailInput,
) => {
  const baseUrl = getEmailBaseUrl();
  const replyTo = getResendReplyTo();

  return renderTransactionalEmail(
    CONTACT_FORM_RECEIVED_EMAIL_SUBJECT,
    <ContactFormReceivedEmailTemplate
      baseUrl={baseUrl}
      name={input.name}
      {...definedProps({
        contactEmail: replyTo ?? undefined,
      })}
    />,
  );
};

export type RenderContactFormSupportEmailInput = {
  category: ContactFormCategory;
  message: string;
  name: string;
  reporterEmail: string;
  username?: string;
  discogsUserId?: string;
};

export const renderContactFormSupportEmail = async (
  input: RenderContactFormSupportEmailInput,
) => {
  const baseUrl = getEmailBaseUrl();
  const replyTo = getResendReplyTo();
  const categoryLabel = contactFormCategoryLabel(input.category);
  const subject = `${CONTACT_FORM_SUPPORT_EMAIL_SUBJECT_PREFIX} [${categoryLabel}] from ${input.name}`;

  return renderTransactionalEmail(
    subject,
    <ContactFormSupportEmailTemplate
      baseUrl={baseUrl}
      category={input.category}
      message={input.message}
      name={input.name}
      reporterEmail={input.reporterEmail}
      {...definedProps({
        contactEmail: replyTo ?? undefined,
        username: input.username,
        discogsUserId: input.discogsUserId,
      })}
    />,
  );
};
