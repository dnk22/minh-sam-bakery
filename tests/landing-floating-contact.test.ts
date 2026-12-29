import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CONTACT_CONFIG } from "../src/landing/config/contact.config.ts";

test("contact channels are explicitly configured and open by default", () => {
  assert.equal(CONTACT_CONFIG.defaultOpen, true);
  assert.deepEqual(CONTACT_CONFIG.channels.map(channel => channel.href), [
    "https://www.facebook.com/minhsambakery.vn", "https://zalo.me/0913561988",
  ]);
});

test("floating contact is mounted once in the shared Landing shell", () => {
  const shell = readFileSync("src/landing/components/runtime/landing-shell.tsx", "utf8");
  assert.equal((shell.match(/<FloatingContact\s*\/>/g) ?? []).length, 1);
  const root = readFileSync("src/app/(landing)/layout.tsx", "utf8");
  assert.match(root, /<LandingShell>/);
});

test("widget supports reduced motion and mobile safe areas", () => {
  const css = readFileSync("src/landing/components/floating-contact/floating-contact.module.css", "utf8");
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /position: fixed/);
});
