import assert from "node:assert/strict";
import test from "node:test";
import { normalizeBannerConfig } from "../src/lib/banner/banner-config.ts";
test("banner config is scoped to position", () => {
  assert.equal(normalizeBannerConfig("home_hero", {showContent:false,showCaption:false}).showContent,false);
  assert.equal(normalizeBannerConfig("home_hero", {}).showCaption,undefined);
  assert.equal(normalizeBannerConfig("about_hero", {opacity:.4,showContent:false}).opacity,undefined);
});
test("banner config constrains durations and effects", () => {
  const config = normalizeBannerConfig("home_gifting", {transition:"none",intervalMs:1,transitionDurationMs:900});
  assert.equal(config.intervalMs,2000);
  assert.equal(config.transitionDurationMs,0);
});
