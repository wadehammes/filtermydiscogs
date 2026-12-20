export const SUPPORT_PROJECT_TOAST_LOGIN_THRESHOLD = 2;

export const SUPPORT_PROJECT_TOAST_ID = "support-project";

export const SUPPORT_PROJECT_TOAST_SESSION_KEY =
  "fmd-support-project-toast-shown";

export const SUPPORT_PROJECT_TOAST_CONTEXT_SESSION_KEY =
  "fmd-support-project-toast-context";

export const SUPPORT_PROJECT_ABOUT_PATH = "/about#support";

export const SUPPORT_PROJECT_DONATE_PATH = "/settings?section=support";

export const SUPPORT_SECTION_ID = "support";

export const SUPPORT_PROJECT_NAV_LABEL = "Donate";

export const buildSupportProjectToastTitle = (siteName: string): string =>
  `Keep ${siteName} running`;

export const SUPPORT_PROJECT_TOAST_DESCRIPTION =
  "FilterMyDisco.gs is free and solo-maintained. Donations cover hosting and development.";

export const SUPPORT_PROJECT_TOAST_AFTER_COLLECTION_ASK_DESCRIPTION =
  "Glad Ask helped. Optional tips keep the app free for everyone.";

export const SUPPORT_PROJECT_TOAST_AFTER_FIRST_PLAYLIST_DESCRIPTION =
  "Your first playlist is saved. Donations help cover hosting and development.";

export type SupportProjectToastContext =
  "collectionAsk" | "firstPlaylist" | "default";

export const resolveSupportProjectToastDescription = (
  context: SupportProjectToastContext,
): string => {
  if (context === "collectionAsk") {
    return SUPPORT_PROJECT_TOAST_AFTER_COLLECTION_ASK_DESCRIPTION;
  }

  if (context === "firstPlaylist") {
    return SUPPORT_PROJECT_TOAST_AFTER_FIRST_PLAYLIST_DESCRIPTION;
  }

  return SUPPORT_PROJECT_TOAST_DESCRIPTION;
};
