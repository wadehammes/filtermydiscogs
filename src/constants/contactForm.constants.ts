export const CONTACT_FORM_CATEGORY_VALUES = [
  "general",
  "feature_request",
  "question",
  "other",
] as const;

export type ContactFormCategory = (typeof CONTACT_FORM_CATEGORY_VALUES)[number];

export const CONTACT_FORM_NAME_MAX_LENGTH = 120;
export const CONTACT_FORM_MESSAGE_MAX_LENGTH = 4000;

export const CONTACT_FORM_CATEGORY_OPTIONS = [
  { value: "general", label: "General" },
  { value: "feature_request", label: "Feature idea" },
  { value: "question", label: "Question" },
  { value: "other", label: "Other" },
] as const satisfies ReadonlyArray<{
  value: ContactFormCategory;
  label: string;
}>;

export const CONTACT_NAV_LABEL = "Contact";

export const CONTACT_FORM_PAGE_TITLE = "Contact";
export const CONTACT_FORM_PAGE_LEDE_LINES = [
  "Question about the app, or something you wish it did?",
  "The FAQ might already have the answer. If not, pick a topic and send a note.",
] as const;

export const CONTACT_FORM_PAGE_LEDE = CONTACT_FORM_PAGE_LEDE_LINES.join("");

export const CONTACT_FORM_LOGIN_GATE_LEDE =
  "Sign in with Discogs to send a message.";

export const CONTACT_FORM_MESSAGE_PLACEHOLDER = "Your message";

export const CONTACT_FORM_SUCCESS_TOAST_MESSAGE =
  "Message sent. We will reply by email when needed.";

export const CONTACT_FORM_SUBMIT_LABEL = "Send message";
export const CONTACT_FORM_SUBMIT_LOADING_LABEL = "Sending...";

export const CONTACT_FORM_DISCOGS_USERNAME_LABEL = "Discogs username";
export const CONTACT_FORM_DISCOGS_USERNAME_REQUIRED_MESSAGE =
  "Discogs username is required";

export const contactFormCategoryLabel = (
  category: ContactFormCategory,
): string => {
  const match = CONTACT_FORM_CATEGORY_OPTIONS.find(
    (option) => option.value === category,
  );
  return match?.label ?? category;
};

export const CONTACT_PAGE_BUG_REPORT_TILE_BODY =
  "App bugs go through the bug report, not this form.";

export const CONTACT_PAGE_EMAIL_TILE_BODY =
  "Prefer not to use the form? Email us directly with the link below.";

export const CONTACT_PAGE_FAQ_TILE_BODY =
  "Quick answers on sign-in, filters, sharing, playback, and your account.";
