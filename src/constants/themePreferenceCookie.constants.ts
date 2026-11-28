import { VIEW_COOKIE_MAX_AGE_SECONDS } from "src/constants/collectionViewCookie.constants";

export const THEME_PREFERENCE_COOKIE_MAX_AGE_SECONDS =
  VIEW_COOKIE_MAX_AGE_SECONDS;

export const themePreferenceCookieAttributeSuffix = `; path=/; max-age=${THEME_PREFERENCE_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
