import { WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY } from "src/constants/whatsNew.constants";

export const markWhatsNewOpenAfterReload = (): void => {
  try {
    sessionStorage.setItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY, "1");
  } catch {}
};

export const hasWhatsNewOpenAfterReloadIntent = (): boolean => {
  try {
    return (
      sessionStorage.getItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY) === "1"
    );
  } catch {
    return false;
  }
};

export const clearWhatsNewOpenAfterReloadIntent = (): void => {
  try {
    sessionStorage.removeItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY);
  } catch {}
};
