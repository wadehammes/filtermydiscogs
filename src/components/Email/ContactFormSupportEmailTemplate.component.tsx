import { Section } from "react-email";
import { EmailFooter } from "src/components/Email/EmailFooter.component";
import { EmailHeader } from "src/components/Email/EmailHeader.component";
import { EmailLayout } from "src/components/Email/EmailLayout.component";
import {
  EmailSupportDetailField,
  EmailSupportMessageSection,
} from "src/components/Email/EmailSupportDetailField.component";
import { emailClasses } from "src/components/Email/emailClasses";
import type { ContactFormCategory } from "src/constants/contactForm.constants";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";
import {
  buildContactFormSupportPreview,
  CONTACT_FORM_SUPPORT_EMAIL_SUBJECT_PREFIX,
  contactFormSupportEmailCopy,
} from "src/constants/contactFormEmailCopy.constants";
import { getEmailBaseUrl } from "src/lib/emailConstants";

export type ContactFormSupportEmailTemplateProps = {
  baseUrl?: string;
  category: ContactFormCategory;
  message: string;
  name: string;
  reporterEmail: string;
  username?: string;
  discogsUserId?: string;
};

export const ContactFormSupportEmailTemplate = ({
  baseUrl = getEmailBaseUrl(),
  category,
  message,
  name,
  reporterEmail,
  username,
  discogsUserId,
}: ContactFormSupportEmailTemplateProps) => {
  const preview = buildContactFormSupportPreview(category, name);
  const title = CONTACT_FORM_SUPPORT_EMAIL_SUBJECT_PREFIX;

  let discogsUserValue: string | null = null;
  if (username && discogsUserId) {
    discogsUserValue = `${username} (${discogsUserId})`;
  } else if (username) {
    discogsUserValue = username;
  }

  return (
    <EmailLayout preview={preview} title={title}>
      <EmailHeader baseUrl={baseUrl} />

      <Section className={emailClasses.content}>
        <EmailSupportDetailField
          label={contactFormSupportEmailCopy.categoryLabel}
          value={contactFormCategoryLabel(category)}
        />
        <EmailSupportDetailField
          label={contactFormSupportEmailCopy.nameLabel}
          value={name}
        />
        <EmailSupportDetailField
          label={contactFormSupportEmailCopy.replyToLabel}
          value={reporterEmail}
        />
        {discogsUserValue ? (
          <EmailSupportDetailField
            label={contactFormSupportEmailCopy.discogsUserLabel}
            value={discogsUserValue}
          />
        ) : null}
        <EmailSupportMessageSection
          heading={contactFormSupportEmailCopy.messageHeading}
          message={message}
        />
      </Section>

      <EmailFooter baseUrl={baseUrl} supportInbound />
    </EmailLayout>
  );
};
