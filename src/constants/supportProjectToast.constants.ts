export const SUPPORT_PROJECT_TOAST_LOGIN_THRESHOLD = 2;

export const SUPPORT_PROJECT_TOAST_ID = "support-project";

export const SUPPORT_PROJECT_TOAST_SESSION_KEY =
  "fmd-support-project-toast-shown";

export const SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY =
  "fmd-support-project-toast-context";

export const SUPPORT_PROJECT_ABOUT_PATH = "/about#support";

export const SUPPORT_PROJECT_DONATE_PATH = "/settings?section=support";

export const SUPPORT_SECTION_ID = "support";

export const SUPPORT_PROJECT_NAV_LABEL = "Support the app";

export const SUPPORT_PROJECT_CHECKOUT_SUBMIT_LABEL = "Continue";

export const buildSupportProjectToastTitle = (siteName: string): string =>
  `Keep ${siteName} running`;

export const SUPPORT_PROJECT_TOAST_DESCRIPTION =
  "FilterMyDisco.gs is free and solo-maintained. One-time support covers hosting and development.";

export const SUPPORT_PROJECT_TOAST_AFTER_COLLECTION_ASK_DESCRIPTION =
  "Glad Ask helped. Optional tips keep the app free for everyone.";

export const SUPPORT_PROJECT_TOAST_AFTER_FIRST_PLAYLIST_DESCRIPTION =
  "Your first playlist is saved. Support helps cover hosting and development.";

export const SUPPORT_PROJECT_TOAST_AFTER_FIRST_SAVED_VIEW_DESCRIPTION =
  "Your first saved view is ready. Support helps keep digging free for everyone.";

export const SUPPORT_PROJECT_TOAST_AFTER_FIRST_PUBLIC_SHARE_DESCRIPTION =
  "Thanks for sharing. Optional tips help cover hosting and development.";

export const SUPPORT_PROJECT_TOAST_API_CONTEXTS = [
  "collectionAsk",
  "firstPlaylist",
  "firstSavedView",
  "firstPublicShare",
] as const;

export type SupportProjectToastApiContext =
  (typeof SUPPORT_PROJECT_TOAST_API_CONTEXTS)[number];

export type SupportProjectToastContext =
  SupportProjectToastApiContext | "default";

export const resolveSupportProjectToastDescription = (
  context: SupportProjectToastContext,
): string => {
  if (context === "collectionAsk") {
    return SUPPORT_PROJECT_TOAST_AFTER_COLLECTION_ASK_DESCRIPTION;
  }

  if (context === "firstPlaylist") {
    return SUPPORT_PROJECT_TOAST_AFTER_FIRST_PLAYLIST_DESCRIPTION;
  }

  if (context === "firstSavedView") {
    return SUPPORT_PROJECT_TOAST_AFTER_FIRST_SAVED_VIEW_DESCRIPTION;
  }

  if (context === "firstPublicShare") {
    return SUPPORT_PROJECT_TOAST_AFTER_FIRST_PUBLIC_SHARE_DESCRIPTION;
  }

  return SUPPORT_PROJECT_TOAST_DESCRIPTION;
};
