import { Link, Section, Text } from "react-email";
import { EmailFooter } from "src/components/Email/EmailFooter.component";
import { EmailHeader } from "src/components/Email/EmailHeader.component";
import { EmailLayout } from "src/components/Email/EmailLayout.component";
import { emailClasses } from "src/components/Email/emailClasses";
import type { ContactFormCategory } from "src/constants/contactForm.constants";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";
import {
  buildContactFormSupportPreview,
  CONTACT_FORM_SUPPORT_EMAIL_SUBJECT_PREFIX,
} from "src/constants/contactFormEmailCopy.constants";
import { getEmailBaseUrl } from "src/lib/emailConstants";

export type ContactFormSupportEmailTemplateProps = {
  baseUrl?: string;
  category: ContactFormCategory;
  message: string;
  name: string;
  reporterEmail: string;
};

export const ContactFormSupportEmailTemplate = ({
  baseUrl = getEmailBaseUrl(),
  category,
  message,
  name,
  reporterEmail,
}: ContactFormSupportEmailTemplateProps) => {
  const preview = buildContactFormSupportPreview(category, name);
  const title = CONTACT_FORM_SUPPORT_EMAIL_SUBJECT_PREFIX;

  return (
    <EmailLayout preview={preview} title={title}>
      <EmailHeader baseUrl={baseUrl} />

      <Section className={emailClasses.content}>
        <Text className={emailClasses.supportInboxCategory}>
          {contactFormCategoryLabel(category)}
        </Text>
        <Text className={emailClasses.supportInboxMessage}>{message}</Text>
        <Text className={emailClasses.supportInboxName}>{name}</Text>
        <Link className={emailClasses.link} href={`mailto:${reporterEmail}`}>
          {reporterEmail}
        </Link>
      </Section>

      <EmailFooter baseUrl={baseUrl} supportInbound />
    </EmailLayout>
  );
};
