export const BANNER_TRANSITIONS = ["none", "fade", "slide", "zoom", "fade-slide"] as const;
export type BannerTransition = typeof BANNER_TRANSITIONS[number];
export type BannerConfig = {
  opacity?: number;
  overlayOpacity: number;
  showContent?: boolean;
  showCaption?: boolean;
  transition: BannerTransition;
  intervalMs: number;
  transitionDurationMs: number;
};
export function defaultBannerConfig(position: string): BannerConfig {
  return { ...(position === "home_hero" ? { opacity: 1, showContent: true } : { showCaption: true }), overlayOpacity: position === "home_hero" ? .2 : .4, transition: "fade", intervalMs: 6000, transitionDurationMs: 800 };
}
export function normalizeBannerConfig(position: string, input: unknown): BannerConfig {
  const defaults = defaultBannerConfig(position);
  const raw = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const number = (key: string, min: number, max: number, fallback: number) => typeof raw[key] === "number" && Number.isFinite(raw[key]) ? Math.max(min, Math.min(max, raw[key])) : fallback;
  const bool = (key: string) => typeof raw[key] === "boolean" ? raw[key] : true;
  const transition = BANNER_TRANSITIONS.includes(raw.transition as BannerTransition) ? raw.transition as BannerTransition : defaults.transition;
  return {
    ...(position === "home_hero" ? { opacity: number("opacity", .2, 1, 1), showContent: bool("showContent") } : { showCaption: bool("showCaption") }),
    overlayOpacity: number("overlayOpacity", 0, 1, defaults.overlayOpacity),
    transition, intervalMs: number("intervalMs", 2000, 15000, 6000),
    transitionDurationMs: transition === "none" ? 0 : number("transitionDurationMs", 200, 2000, 800),
  };
}
