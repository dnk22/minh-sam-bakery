import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import {
  CMS_COLOR_THEMES,
  CMS_COLOR_THEME_STORAGE_KEY,
  CMS_THEME_STORAGE_KEY,
  DEFAULT_CMS_COLOR_THEME,
  getCmsThemeBootstrapScript,
  normalizeCmsColorTheme,
  normalizeCmsThemeMode,
} from "../src/cms/theme/color-theme-presets.ts";

const source = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("Amber is first and the six color preferences are validated independently of display mode", () => {
  assert.deepEqual(CMS_COLOR_THEMES.map(({ id }) => id), ["amber", "default", "blue", "emerald", "violet", "burgundy"]);
  assert.equal(DEFAULT_CMS_COLOR_THEME, "amber");
  for (const { id } of CMS_COLOR_THEMES) assert.equal(normalizeCmsColorTheme(id), id);
  for (const invalid of [null, "", "dark", "unknown"]) assert.equal(normalizeCmsColorTheme(invalid), "amber");
  assert.equal(normalizeCmsThemeMode("dark"), "dark");
  assert.equal(normalizeCmsThemeMode("amber"), "system");
});

function bootstrap(values: Record<string, string>, blocked = false) {
  const attrs: Record<string, string> = {};
  runInNewContext(getCmsThemeBootstrapScript(), {
    document: { documentElement: { setAttribute: (key: string, value: string) => { attrs[key] = value; } } },
    localStorage: {
      getItem(key: string) {
        if (blocked) throw new Error("Storage is unavailable");
        return values[key] ?? null;
      },
    },
  });
  return attrs;
}

test("bootstrap restores both preferences before hydration, including Slate", () => {
  for (const { id } of CMS_COLOR_THEMES) {
    for (const mode of ["light", "dark", "system"]) {
      assert.deepEqual(bootstrap({ [CMS_THEME_STORAGE_KEY]: mode, [CMS_COLOR_THEME_STORAGE_KEY]: id }), {
        "data-cms-theme": mode, "data-cms-color-theme": id,
      });
    }
  }
});

test("bootstrap handles missing, invalid and blocked storage", () => {
  const defaults = { "data-cms-theme": "system", "data-cms-color-theme": "amber" };
  assert.deepEqual(bootstrap({}), defaults);
  assert.deepEqual(bootstrap({ [CMS_THEME_STORAGE_KEY]: "invalid", [CMS_COLOR_THEME_STORAGE_KEY]: "invalid" }), defaults);
  assert.deepEqual(bootstrap({}, true), defaults);
});

function luminance(hex: string) {
  const rgb = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrast(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test("custom palettes have three scoped branches with matching swatches and readable foregrounds", () => {
  const css = source("src/cms/styles/cms-color-themes.css");
  for (const preset of CMS_COLOR_THEMES) {
    const blocks = [...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)]
      .filter(([, selector]) => selector.includes('data-cms-color-theme="' + preset.id + '"') && !selector.includes(":not([data-cms-color-theme"));
    if (preset.id === "default") {
      assert.equal(blocks.length, 0, "Slate must retain base tokens");
      continue;
    }
    assert.equal(blocks.length, 3, preset.id);
    for (const [, selector, body] of blocks) {
      const dark = selector.includes('[data-cms-theme="dark"]') && !selector.includes('[data-cms-theme="light"]')
        || !selector.includes('[data-cms-theme="light"]') && selector.includes('[data-cms-theme="system"]');
      const get = (name: string) => body.match(new RegExp("--cms-" + name + ":\\s*(#[0-9a-fA-F]{6});"))?.[1] ?? "";
      assert.ok(selector.includes(":where(.cms-root, .cms-portal)"));
      assert.equal(get("primary"), dark ? preset.swatch.dark : preset.swatch.light);
      assert.ok(contrast(get("primary"), get("primary-foreground")) >= 4.5, preset.id);
      assert.ok(contrast(get("accent"), get("accent-foreground")) >= 4.5, preset.id);
      assert.ok(!/--cms-(background|card|input|border|destructive|badge-background):/.test(body), "neutral and semantic tokens remain untouched");
    }
  }
  assert.match(css, /@media \(prefers-color-scheme: dark\)/);
});

test("color setting reuses the existing provider and appearance section", () => {
  const provider = source("src/cms/context/cms-preferences.tsx");
  const controls = source("src/cms/features/settings/appearance-controls.tsx");
  const layout = source("src/app/(cms)/cms/layout.tsx");
  assert.match(provider, /colorTheme: DEFAULT_CMS_COLOR_THEME/);
  assert.match(provider, /normalizeCmsColorTheme\(readPreference\(STORAGE_KEYS.colorTheme\)\)/);
  assert.match(provider, /resetColorTheme: \(\) =>/);
  assert.match(provider, /resetAll: \(\) => \{[\s\S]*?applyCmsColorTheme\(defaults.colorTheme\)/);
  assert.match(controls, /<ColorThemePicker value=\{preferences.colorTheme\} onValueChange=\{preferences.setColorTheme\}/);
  assert.match(layout, /getCmsThemeBootstrapScript\(\)/);
  assert.ok(layout.indexOf('import "@/cms/styles/cms.css"') < layout.indexOf('import "@/cms/styles/cms-color-themes.css"'));
});
