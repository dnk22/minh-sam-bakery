/** CMS-only preference metadata. Slate deliberately has no palette overrides. */
export const CMS_COLOR_THEMES = [
  { id: "amber", label: "Amber", swatch: { light: "#B45309", dark: "#FBBF24" } },
  { id: "default", label: "Slate", swatch: { light: "#0F172A", dark: "#E2E8F0" } },
  { id: "blue", label: "Ocean Blue", swatch: { light: "#2563EB", dark: "#60A5FA" } },
  { id: "emerald", label: "Emerald", swatch: { light: "#047857", dark: "#34D399" } },
  { id: "violet", label: "Violet", swatch: { light: "#7C3AED", dark: "#A78BFA" } },
  { id: "burgundy", label: "Burgundy", swatch: { light: "#881337", dark: "#FB7185" } },
] as const;

export type CmsColorTheme = (typeof CMS_COLOR_THEMES)[number]["id"];
export const DEFAULT_CMS_COLOR_THEME: CmsColorTheme = "amber";
export const CMS_COLOR_THEME_STORAGE_KEY = "minhsam-cms-color-theme";
export const CMS_THEME_STORAGE_KEY = "minhsam-cms-theme";
export const CMS_THEME_MODES = ["light", "dark", "system"] as const;
export type CmsThemeMode = (typeof CMS_THEME_MODES)[number];

export function normalizeCmsColorTheme(value: string | null): CmsColorTheme {
  return CMS_COLOR_THEMES.find((preset) => preset.id === value)?.id ?? DEFAULT_CMS_COLOR_THEME;
}

export function normalizeCmsThemeMode(value: string | null): CmsThemeMode {
  return CMS_THEME_MODES.find((mode) => mode === value) ?? "system";
}

/** Before hydration, set the same validated preferences used by the client provider.
 * Only fixed, application-owned values are interpolated into the inline script.
 */
export function getCmsThemeBootstrapScript(): string {
  return `(function(){
    var root=document.documentElement;
    function apply(key,allowed,fallback,attribute){
      var value;
      try{value=localStorage.getItem(key)}catch(e){}
      root.setAttribute(attribute,allowed.indexOf(value)!==-1?value:fallback);
    }
    apply(${JSON.stringify(CMS_THEME_STORAGE_KEY)},${JSON.stringify(CMS_THEME_MODES)},"system","data-cms-theme");
    apply(${JSON.stringify(CMS_COLOR_THEME_STORAGE_KEY)},${JSON.stringify(CMS_COLOR_THEMES.map((preset)=>preset.id))},${JSON.stringify(DEFAULT_CMS_COLOR_THEME)},"data-cms-color-theme");
  })();`;
}
