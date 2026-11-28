import { THEME_STORAGE_KEY } from "src/constants/storageKeys";
import { resolveThemeInitAttribute } from "src/utils/themeAppearance";
import { shouldHonorStoredThemePreference } from "src/utils/themePreferenceCookie";

export const applyThemeFromStorage = (): void => {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    const resolvedTheme = resolveThemeInitAttribute({
      stored,
      prefersDark,
      hasPersistedThemePreference: shouldHonorStoredThemePreference(),
    });

    document.documentElement.setAttribute("data-theme", resolvedTheme);
  } catch {
    return;
  }
};
