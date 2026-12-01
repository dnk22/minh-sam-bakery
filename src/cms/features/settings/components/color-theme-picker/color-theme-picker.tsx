"use client";

import * as RadioGroup from "@radix-ui/react-radio-group";
import { Check } from "lucide-react";
import type { CSSProperties } from "react";

import { CMS_COLOR_THEMES, normalizeCmsColorTheme, type CmsColorTheme } from "@/cms/theme/color-theme-presets";

import styles from "./color-theme-picker.module.css";

type ColorThemePickerProps = {
  value: CmsColorTheme;
  onValueChange: (value: CmsColorTheme) => void;
};

export function ColorThemePicker({ value, onValueChange }: ColorThemePickerProps) {
  const selected = CMS_COLOR_THEMES.find((preset) => preset.id === value) ?? CMS_COLOR_THEMES[0];

  return (
    <div className={styles.root}>
      <RadioGroup.Root
        aria-label="Màu giao diện"
        className={styles.options}
        value={value}
        onValueChange={(next) => onValueChange(normalizeCmsColorTheme(next))}
      >
        {CMS_COLOR_THEMES.map((preset) => (
          <RadioGroup.Item
            aria-label={preset.label}
            className={styles.option}
            key={preset.id}
            style={{
              "--swatch-light": preset.swatch.light,
              "--swatch-dark": preset.swatch.dark,
            } as CSSProperties}
            title={preset.label}
            value={preset.id}
          >
            <span className={styles.swatch}>
              <RadioGroup.Indicator className={styles.indicator}>
                <Check aria-hidden="true" size={20} strokeWidth={2.5} />
              </RadioGroup.Indicator>
            </span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <p className={styles.caption} aria-live="polite">
        Màu đang sử dụng: <strong>{selected.label}</strong>
        {selected.id === "amber" ? " (Mặc định)" : selected.id === "default" ? " (Giao diện gốc)" : ""}
      </p>
    </div>
  );
}
