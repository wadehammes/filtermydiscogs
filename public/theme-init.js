(() => {
  try {
    const storageKey = "filtermydiscogs_theme";
    const stored = localStorage.getItem(storageKey);
    const paletteThemes = new Set([
      "amber",
      "aurora",
      "codex",
      "dark",
      "dim",
      "discogs",
      "ember",
      "forest",
      "futuristic",
      "high-contrast",
      "lavender",
      "light",
      "midnight",
      "ocean",
      "prism",
      "sepia",
      "slate",
      "sunset",
      "summer",
      "terracotta",
      "wine",
    ]);
    const systemDarkPalette = "dark";
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    const hasDiscogsUsername = document.cookie.split(";").some((cookie) => {
      const trimmed = cookie.trim();
      return (
        trimmed.startsWith("discogs_username=") &&
        trimmed.length > "discogs_username=".length
      );
    });
    const hasPersistedThemePreference =
      hasDiscogsUsername ||
      document.cookie
        .split(";")
        .some((cookie) =>
          cookie.trim().startsWith("filtermydiscogs_theme_pref="),
        );
    const hasViewStateCookie = document.cookie
      .split(";")
      .some((cookie) => cookie.trim().startsWith("filtermydiscogs_view="));
    let resolvedTheme;

    if (!hasPersistedThemePreference) {
      resolvedTheme = prefersDark ? systemDarkPalette : "light";
    } else if (stored && paletteThemes.has(stored)) {
      resolvedTheme = stored;
    } else if (stored === "system") {
      resolvedTheme = prefersDark ? systemDarkPalette : "light";
    } else {
      resolvedTheme = prefersDark ? systemDarkPalette : "light";
    }

    document.documentElement.setAttribute("data-theme", resolvedTheme);

    if (hasPersistedThemePreference || hasViewStateCookie) {
      const viewStorageKey = "filtermydiscogs_view_state";
      const viewRaw = localStorage.getItem(viewStorageKey);
      if (viewRaw) {
        try {
          const parsed = JSON.parse(viewRaw);
          const currentView = parsed?.currentView;
          if (
            currentView === "card" ||
            currentView === "list" ||
            currentView === "random"
          ) {
            document.documentElement.setAttribute(
              "data-collection-view",
              currentView,
            );
            document.cookie =
              "filtermydiscogs_view=" +
              currentView +
              "; path=/; max-age=31536000; SameSite=Lax";
          }
        } catch (_viewError) {}
      }
    }
  } catch (_e) {}
})();
