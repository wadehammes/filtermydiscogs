import { Section, Text } from "react-email";
import { EmailFooter } from "src/components/Email/EmailFooter.component";
import { EmailHeader } from "src/components/Email/EmailHeader.component";
import { EmailLayout } from "src/components/Email/EmailLayout.component";
import { emailClasses } from "src/components/Email/emailClasses";
import {
  buildContactFormReceivedPreview,
  CONTACT_FORM_RECEIVED_EMAIL_SUBJECT,
  contactFormReceivedEmailCopy,
} from "src/constants/contactFormEmailCopy.constants";
import { getEmailBaseUrl } from "src/lib/emailConstants";
import { definedProps } from "src/utils/definedProps";

export type ContactFormReceivedEmailTemplateProps = {
  baseUrl?: string;
  contactEmail?: string;
  name: string;
};

export const ContactFormReceivedEmailTemplate = ({
  baseUrl = getEmailBaseUrl(),
  contactEmail,
  name,
}: ContactFormReceivedEmailTemplateProps) => {
  const preview = buildContactFormReceivedPreview(name);

  return (
    <EmailLayout preview={preview} title={CONTACT_FORM_RECEIVED_EMAIL_SUBJECT}>
      <EmailHeader baseUrl={baseUrl} />

      <Section className={emailClasses.content}>
        <Text className={emailClasses.greeting}>
          {contactFormReceivedEmailCopy.greeting(name)}
        </Text>
        <Text className={emailClasses.paragraph}>
          {contactFormReceivedEmailCopy.body}
        </Text>
        <Text className={emailClasses.muted}>
          {contactFormReceivedEmailCopy.footnote}
        </Text>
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
