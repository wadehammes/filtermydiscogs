import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { THEME_STORAGE_KEY } from "src/constants/storageKeys";
import { setDocumentCookieForTests } from "src/tests/utils/documentCookie";
import { applyThemeFromStorage } from "src/utils/applyThemeFromStorage";
import { formatThemePreferenceCookie } from "src/utils/themePreferenceCookie";

describe("applyThemeFromStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    setDocumentCookieForTests("");
  });

  afterEach(() => {
    setDocumentCookieForTests("");
  });

  it("uses OS preference when logged out", () => {
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-color-scheme: dark)",
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }));
    localStorage.setItem(THEME_STORAGE_KEY, "sepia");

    applyThemeFromStorage();

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("uses stored palette theme when discogs_username is present", () => {
    setDocumentCookieForTests("discogs_username=testuser");
    localStorage.setItem(THEME_STORAGE_KEY, "sepia");

    applyThemeFromStorage();

    expect(document.documentElement.getAttribute("data-theme")).toBe("sepia");
  });

  it("uses stored palette theme when the theme preference cookie is set", () => {
    setDocumentCookieForTests(formatThemePreferenceCookie("sepia"));
    localStorage.setItem(THEME_STORAGE_KEY, "sepia");

    applyThemeFromStorage();

    expect(document.documentElement.getAttribute("data-theme")).toBe("sepia");
  });

  it("resolves system preference when the theme preference cookie is set", () => {
    setDocumentCookieForTests(formatThemePreferenceCookie("system"));
    localStorage.setItem(THEME_STORAGE_KEY, "system");
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-color-scheme: dark)",
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }));

    applyThemeFromStorage();

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});
