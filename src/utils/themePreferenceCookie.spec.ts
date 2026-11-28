import { afterEach, describe, expect, it } from "@jest/globals";
import { setDocumentCookieForTests } from "src/tests/utils/documentCookie";
import {
  clearThemePreferenceCookie,
  formatThemePreferenceCookie,
  hasPersistedThemePreferenceCookie,
  parseThemePreferenceCookie,
  shouldHonorStoredThemePreference,
  syncThemePreferenceCookie,
} from "src/utils/themePreferenceCookie";

describe("themePreferenceCookie", () => {
  afterEach(() => {
    setDocumentCookieForTests("");
  });

  it("formats and parses stored theme values", () => {
    expect(parseThemePreferenceCookie("light")).toBe("light");
    expect(parseThemePreferenceCookie("system")).toBe("system");
    expect(parseThemePreferenceCookie("not-a-theme")).toBeUndefined();
  });

  it("detects a synced theme preference cookie", () => {
    expect(hasPersistedThemePreferenceCookie()).toBe(false);

    syncThemePreferenceCookie("sepia");

    expect(hasPersistedThemePreferenceCookie()).toBe(true);
    expect(document.cookie).toContain(formatThemePreferenceCookie("sepia"));
  });

  it("honors stored preferences when discogs_username is set", () => {
    setDocumentCookieForTests("discogs_username=testuser");

    expect(hasPersistedThemePreferenceCookie()).toBe(false);
    expect(shouldHonorStoredThemePreference()).toBe(true);
  });

  it("clears the theme preference cookie", () => {
    syncThemePreferenceCookie("dark");
    clearThemePreferenceCookie();

    expect(hasPersistedThemePreferenceCookie()).toBe(false);
  });
});
