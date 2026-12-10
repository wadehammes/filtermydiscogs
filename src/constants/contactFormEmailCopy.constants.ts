import type { ContactFormCategory } from "src/constants/contactForm.constants";
import { contactFormCategoryLabel } from "src/constants/contactForm.constants";
import { SITE_NAME } from "src/constants/siteMetadata";

export const CONTACT_FORM_RECEIVED_EMAIL_SUBJECT = `We received your ${SITE_NAME} message`;

export const CONTACT_FORM_SUPPORT_EMAIL_SUBJECT_PREFIX = `${SITE_NAME} contact`;

export const buildContactFormReceivedPreview = (name: string): string =>
  `Thanks, ${name}. We received your message.`;

export const buildContactFormSupportPreview = (
  category: ContactFormCategory,
  name: string,
): string =>
  `${CONTACT_FORM_SUPPORT_EMAIL_SUBJECT_PREFIX} (${contactFormCategoryLabel(category)}) from ${name}`;

export const contactFormReceivedEmailCopy = {
  greeting: (name: string): string => `Hi ${name},`,
  body: "We received your message and will follow up by email if a reply is needed.",
  footnote:
    "We read every feature idea, even when we cannot reply to each one.",
} as const;

export const contactFormSupportEmailCopy = {
  messageHeading: "Message",
  categoryLabel: "Topic",
  nameLabel: "Discogs username",
  replyToLabel: "Reply to",
  discogsUserLabel: "Discogs user",
} as const;
