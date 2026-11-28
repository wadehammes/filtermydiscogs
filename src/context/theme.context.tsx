"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  Suspense,
  use,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { browser } from "react-dom";
import { THEME_STORAGE_KEY } from "src/constants/storageKeys";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import type {
  PaletteTheme,
  StoredTheme,
} from "src/types/userPreferences.types";
import { runDomViewTransition } from "src/utils/runDomViewTransition";
import {
  isPaletteTheme,
  isStoredTheme,
  resolvePaletteTheme,
} from "src/utils/themeAppearance";
import { syncThemePreferenceCookie } from "src/utils/themePreferenceCookie";

interface ThemeContextType {
  theme: StoredTheme;
  resolvedTheme: PaletteTheme;
  setTheme: (theme: StoredTheme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const readStoredThemePreference = (storageKey: string): StoredTheme | null => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const stored = localStorage.getItem(storageKey);
    if (stored && isStoredTheme(stored)) {
      return stored;
    }
  } catch {
    return null;
  }

  return null;
};

const readClientPrefersDark = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

const applyThemeToDocument = (paletteTheme: PaletteTheme) => {
  if (typeof document === "undefined") {
    return;
  }

  const rootElement = document.documentElement;
  const currentTheme = rootElement.getAttribute("data-theme");

  if (currentTheme === paletteTheme) {
    return;
  }

  const applyPaletteTheme = () => {
    rootElement.setAttribute("data-theme", paletteTheme);

    if (currentTheme) {
      rootElement.classList.add("theme-transitioning");
      requestAnimationFrame(() => {
        rootElement.classList.remove("theme-transitioning");
      });
    }
  };

  runDomViewTransition(applyPaletteTheme);
};

const documentMatchesThemeInit = (domTheme: PaletteTheme | null): boolean => {
  if (!domTheme) {
    return false;
  }

  const stored = readStoredThemePreference(THEME_STORAGE_KEY) ?? "system";
  const initPalette = resolvePaletteTheme(stored, readClientPrefersDark());

  return domTheme === initPalette;
};

const getInitialPaletteThemeFromDOM = (): PaletteTheme | null => {
  if (typeof document === "undefined") {
    return null;
  }

  const theme = document.documentElement.getAttribute("data-theme");
  if (theme && isPaletteTheme(theme)) {
    return theme;
  }

  return null;
};

const getInitialThemePreference = (): StoredTheme => {
  if (typeof window === "undefined") {
    return "system";
  }

  const stored = readStoredThemePreference(THEME_STORAGE_KEY);
  if (stored) {
    return stored;
  }

  return "system";
};

interface ThemeProviderProps {
  children: React.ReactNode;
}

const themeProviderFallbackValue: ThemeContextType = {
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
};

function ThemeProviderInner({ children }: ThemeProviderProps) {
  use(browser());
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)", false);
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const skipNextResolvedThemeLayoutApplyRef = useRef(false);

  const [theme, setThemeState] = useState<StoredTheme>(() =>
    getInitialThemePreference(),
  );

  const resolvedTheme = useMemo(
    () => resolvePaletteTheme(theme, prefersDark),
    [theme, prefersDark],
  );

  const setTheme = useCallback((newTheme: StoredTheme) => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, newTheme);
      syncThemePreferenceCookie(newTheme);
    } catch {}

    applyThemeToDocument(
      resolvePaletteTheme(newTheme, readClientPrefersDark()),
    );
    skipNextResolvedThemeLayoutApplyRef.current = true;
    setThemeState(newTheme);
  }, []);

  useLayoutEffect(() => {
    if (skipNextResolvedThemeLayoutApplyRef.current) {
      skipNextResolvedThemeLayoutApplyRef.current = false;
      return;
    }

    if (document.documentElement.getAttribute("data-theme") === resolvedTheme) {
      return;
    }

    const domTheme = getInitialPaletteThemeFromDOM();
    if (
      domTheme &&
      domTheme !== resolvedTheme &&
      documentMatchesThemeInit(domTheme)
    ) {
      return;
    }

    applyThemeToDocument(resolvedTheme);
  }, [resolvedTheme]);

  useLayoutEffect(() => {
    if (pathnameRef.current !== pathname) {
      pathnameRef.current = pathname;
      const currentTheme = document.documentElement.getAttribute("data-theme");
      if (currentTheme !== resolvedTheme) {
        applyThemeToDocument(resolvedTheme);
      }
    }
  }, [pathname, resolvedTheme]);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const ThemeProvider = ({ children }: ThemeProviderProps) => (
  <Suspense
    fallback={
      <ThemeContext.Provider value={themeProviderFallbackValue}>
        {children}
      </ThemeContext.Provider>
    }
  >
    <ThemeProviderInner>{children}</ThemeProviderInner>
  </Suspense>
);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
