import { themePreferenceCookieAttributeSuffix } from "src/constants/themePreferenceCookie.constants";
import { THEME_PREFERENCE_COOKIE_NAME } from "src/constants/storageKeys";
import type { StoredTheme } from "src/types/userPreferences.types";
import { assignBrowserDocumentCookie } from "src/utils/browserDocumentCookie";
import { isStoredTheme } from "src/utils/themeAppearance";

const parseCookieValue = (cookieHeader: string): string | undefined => {
  const prefix = `${THEME_PREFERENCE_COOKIE_NAME}=`;
  const match = cookieHeader
    .split(";")
    .map((segment) => segment.trim())
    .find((segment) => segment.startsWith(prefix));

  if (!match) {
    return undefined;
  }

  return decodeURIComponent(match.slice(prefix.length));
};

export const parseThemePreferenceCookie = (
  value: string | undefined,
): StoredTheme | undefined => {
  if (value && isStoredTheme(value)) {
    return value;
  }

  return undefined;
};

export const formatThemePreferenceCookie = (theme: StoredTheme): string =>
  `${THEME_PREFERENCE_COOKIE_NAME}=${encodeURIComponent(theme)}${themePreferenceCookieAttributeSuffix}`;

export const syncThemePreferenceCookie = (theme: StoredTheme) => {
  assignBrowserDocumentCookie(formatThemePreferenceCookie(theme));
};

export const clearThemePreferenceCookie = () => {
  assignBrowserDocumentCookie(
    `${THEME_PREFERENCE_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`,
  );
};

export const hasPersistedThemePreferenceCookie = (): boolean => {
  if (typeof document === "undefined") {
    return false;
  }

  return parseThemePreferenceCookie(parseCookieValue(document.cookie)) !==
    undefined;
};

const DISCOGS_USERNAME_COOKIE = "discogs_username";

const hasActiveDiscogsUsernameCookie = (): boolean => {
  if (typeof document === "undefined") {
    return false;
  }

  const prefix = `${DISCOGS_USERNAME_COOKIE}=`;
  return document.cookie
    .split(";")
    .map((segment) => segment.trim())
    .some(
      (segment) =>
        segment.startsWith(prefix) && segment.length > prefix.length,
    );
};

export const shouldHonorStoredThemePreference = (): boolean =>
  hasActiveDiscogsUsernameCookie() || hasPersistedThemePreferenceCookie();