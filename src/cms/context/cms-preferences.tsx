"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  CMS_COLOR_THEME_STORAGE_KEY,
  CMS_THEME_STORAGE_KEY,
  DEFAULT_CMS_COLOR_THEME,
  normalizeCmsColorTheme,
  normalizeCmsThemeMode,
  type CmsColorTheme,
  type CmsThemeMode,
} from "@/cms/theme/color-theme-presets";

export type CmsTheme = CmsThemeMode;
export type CmsSidebarVariant = "inset" | "floating" | "sidebar";
export type CmsSidebarLayout = "default" | "icon" | "offcanvas";
export type CmsDirection = "ltr" | "rtl";

const STORAGE_KEYS = {
  theme: CMS_THEME_STORAGE_KEY,
  colorTheme: CMS_COLOR_THEME_STORAGE_KEY,
  variant: "minhsam-cms-sidebar-variant",
  layout: "minhsam-cms-sidebar-collapsible",
  direction: "minhsam-cms-direction",
} as const;

const defaults = {
  theme: "system" as CmsTheme,
  colorTheme: DEFAULT_CMS_COLOR_THEME,
  variant: "inset" as CmsSidebarVariant,
  layout: "default" as CmsSidebarLayout,
  direction: "ltr" as CmsDirection,
};

type CmsPreferencesContextValue = {
  theme: CmsTheme;
  setTheme: (value: CmsTheme) => void;
  colorTheme: CmsColorTheme;
  setColorTheme: (value: CmsColorTheme) => void;
  resetColorTheme: () => void;
  sidebarVariant: CmsSidebarVariant;
  setSidebarVariant: (value: CmsSidebarVariant) => void;
  sidebarLayout: CmsSidebarLayout;
  setSidebarLayout: (value: CmsSidebarLayout) => void;
  direction: CmsDirection;
  setDirection: (value: CmsDirection) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (value: boolean) => void;
  offcanvasSidebarOpen: boolean;
  setOffcanvasSidebarOpen: (value: boolean) => void;
  toggleSidebar: () => void;
  resetTheme: () => void;
  resetSidebarVariant: () => void;
  resetSidebarLayout: () => void;
  resetDirection: () => void;
  resetAll: () => void;
};

const CmsPreferencesContext = createContext<CmsPreferencesContextValue | null>(null);

function isOneOf<T extends string>(value: string | null, allowed: readonly T[]): value is T {
  return value !== null && allowed.includes(value as T);
}

function applyCmsTheme(theme: CmsTheme) {
  document.documentElement.dataset.cmsTheme = theme;
}

function applyCmsColorTheme(colorTheme: CmsColorTheme) {
  document.documentElement.dataset.cmsColorTheme = colorTheme;
}

// Storage can be unavailable in restricted browsing contexts. Preferences
// must still apply to the current session.
function readPreference(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function writePreference(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* Session state remains usable. */ }
}
function removePreference(key: string) {
  try { localStorage.removeItem(key); } catch { /* Session state remains usable. */ }
}

export function CmsPreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<CmsTheme>(defaults.theme);
  const [colorTheme, setColorThemeState] = useState<CmsColorTheme>(defaults.colorTheme);
  const [sidebarVariant, setSidebarVariantState] = useState<CmsSidebarVariant>(defaults.variant);
  const [sidebarLayout, setSidebarLayoutState] = useState<CmsSidebarLayout>(defaults.layout);
  const [direction, setDirectionState] = useState<CmsDirection>(defaults.direction);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [offcanvasSidebarOpen, setOffcanvasSidebarOpen] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- Preferences are intentionally hydrated from browser storage after the SSR-safe default render. */
    const storedTheme = normalizeCmsThemeMode(readPreference(STORAGE_KEYS.theme));
    const storedColorTheme = normalizeCmsColorTheme(readPreference(STORAGE_KEYS.colorTheme));
    const storedVariant = readPreference(STORAGE_KEYS.variant);
    const storedLayout = readPreference(STORAGE_KEYS.layout);
    const storedDirection = readPreference(STORAGE_KEYS.direction);

    setThemeState(storedTheme);
    applyCmsTheme(storedTheme);
    setColorThemeState(storedColorTheme);
    applyCmsColorTheme(storedColorTheme);
    if (isOneOf(storedVariant, ["inset", "floating", "sidebar"])) setSidebarVariantState(storedVariant);
    if (isOneOf(storedLayout, ["default", "icon", "offcanvas"])) setSidebarLayoutState(storedLayout);
    if (isOneOf(storedDirection, ["ltr", "rtl"])) setDirectionState(storedDirection);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const setTheme = (value: CmsTheme) => {
    setThemeState(value);
    writePreference(STORAGE_KEYS.theme, value);
    applyCmsTheme(value);
  };
  const setColorTheme = (value: CmsColorTheme) => {
    setColorThemeState(value);
    applyCmsColorTheme(value);
    writePreference(STORAGE_KEYS.colorTheme, value);
  };
  const setSidebarVariant = (value: CmsSidebarVariant) => {
    setSidebarVariantState(value);
    writePreference(STORAGE_KEYS.variant, value);
  };
  const setSidebarLayout = (value: CmsSidebarLayout) => {
    setSidebarLayoutState(value);
    setOffcanvasSidebarOpen(false);
    writePreference(STORAGE_KEYS.layout, value);
  };
  const setDirection = (value: CmsDirection) => {
    setDirectionState(value);
    writePreference(STORAGE_KEYS.direction, value);
  };
  const resetPreference = <T,>(key: keyof typeof STORAGE_KEYS, value: T, setter: (next: T) => void) => {
    removePreference(STORAGE_KEYS[key]);
    setter(value);
  };

  const value: CmsPreferencesContextValue = {
    theme,
    setTheme,
    colorTheme,
    setColorTheme,
    resetColorTheme: () => {
      resetPreference("colorTheme", defaults.colorTheme, setColorThemeState);
      applyCmsColorTheme(defaults.colorTheme);
    },
    sidebarVariant,
    setSidebarVariant,
    sidebarLayout,
    setSidebarLayout,
    direction,
    setDirection,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    offcanvasSidebarOpen,
    setOffcanvasSidebarOpen,
    toggleSidebar: () => {
      if (window.matchMedia("(max-width: 767px)").matches) {
        setMobileSidebarOpen((open) => !open);
      } else if (sidebarLayout === "offcanvas") {
        setOffcanvasSidebarOpen((open) => !open);
      } else {
        setSidebarLayout(sidebarLayout === "default" ? "icon" : "default");
      }
    },
    resetTheme: () => {
      resetPreference("theme", defaults.theme, setThemeState);
      applyCmsTheme(defaults.theme);
    },
    resetSidebarVariant: () => resetPreference("variant", defaults.variant, setSidebarVariantState),
    resetSidebarLayout: () => resetPreference("layout", defaults.layout, setSidebarLayoutState),
    resetDirection: () => resetPreference("direction", defaults.direction, setDirectionState),
    resetAll: () => {
      Object.values(STORAGE_KEYS).forEach(removePreference);
      setThemeState(defaults.theme);
      applyCmsTheme(defaults.theme);
      setColorThemeState(defaults.colorTheme);
      applyCmsColorTheme(defaults.colorTheme);
      setSidebarVariantState(defaults.variant);
      setSidebarLayoutState(defaults.layout);
      setDirectionState(defaults.direction);
      setOffcanvasSidebarOpen(false);
    },
  };

  return (
    <CmsPreferencesContext value={value}>
      <div
        className="cms-root"
        data-cms-theme={theme}
        data-cms-color-theme={colorTheme}
        data-sidebar-layout={sidebarLayout}
        data-sidebar-offcanvas-open={offcanvasSidebarOpen || undefined}
        data-sidebar-variant={sidebarVariant}
        dir={direction}
      >
        {children}
      </div>
    </CmsPreferencesContext>
  );
}

export function useCmsPreferences() {
  const context = useContext(CmsPreferencesContext);
  if (!context) throw new Error("useCmsPreferences must be used inside CmsPreferencesProvider");
  return context;
}
