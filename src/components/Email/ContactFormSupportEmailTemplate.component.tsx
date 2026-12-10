import { Section, Text } from "react-email";
import { EmailFooter } from "src/components/Email/EmailFooter.component";
import { EmailHeader } from "src/components/Email/EmailHeader.component";
import { EmailLayout } from "src/components/Email/EmailLayout.component";
import { emailClasses } from "src/components/Email/emailClasses";
import type { ContactFormCategory } from "src/constants/contactForm.constants";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";
import {
  buildContactFormSupportPreview,
  CONTACT_FORM_SUPPORT_EMAIL_SUBJECT_PREFIX,
  contactFormSupportEmailCopy,
} from "src/constants/contactFormEmailCopy.constants";
import { getEmailBaseUrl } from "src/lib/emailConstants";
import { definedProps } from "src/utils/definedProps";

export type ContactFormSupportEmailTemplateProps = {
  baseUrl?: string;
  category: ContactFormCategory;
  contactEmail?: string;
  message: string;
  name: string;
  reporterEmail: string;
  username?: string;
  discogsUserId?: string;
};

export const ContactFormSupportEmailTemplate = ({
  baseUrl = getEmailBaseUrl(),
  category,
  contactEmail,
  message,
  name,
  reporterEmail,
  username,
  discogsUserId,
}: ContactFormSupportEmailTemplateProps) => {
  const preview = buildContactFormSupportPreview(category, name);
  const title = CONTACT_FORM_SUPPORT_EMAIL_SUBJECT_PREFIX;

  return (
    <EmailLayout preview={preview} title={title}>
      <EmailHeader baseUrl={baseUrl} />

      <Section className={emailClasses.content}>
        <Text className={emailClasses.paragraph}>
          {contactFormSupportEmailCopy.categoryLabel}:{" "}
          {contactFormCategoryLabel(category)}
        </Text>
        <Text className={emailClasses.paragraph}>
          {contactFormSupportEmailCopy.nameLabel}: {name}
        </Text>
        <Text className={emailClasses.paragraph}>
          {contactFormSupportEmailCopy.replyToLabel}: {reporterEmail}
        </Text>
        {username ? (
          <Text className={emailClasses.paragraph}>
            {contactFormSupportEmailCopy.discogsUserLabel}: {username}
            {discogsUserId ? ` (${discogsUserId})` : null}
          </Text>
        ) : null}
        <Text className={emailClasses.paragraph}>
          {contactFormSupportEmailCopy.messageHeading}
        </Text>
        <Text className={emailClasses.paragraph}>{message}</Text>
      </Section>

      <EmailFooter
        {...definedProps({
          baseUrl,
          ...(contactEmail ? { contactEmail } : {}),
        })}
      />
    </EmailLayout>
  );
};
