import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright-core";
import chromiumBin from "@sparticuz/chromium";
import { staticServer } from "../../../scripts/serve-static.mjs";
import { ids, mockBackend } from "../full-static-backend.mjs";

const output = resolve(process.env.STATIC_DIR ?? "../../../out");
const server = await staticServer(output, mockBackend().handle);
server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || await chromiumBin.executablePath(),
  args: process.env.CHROMIUM_PATH ? ["--no-sandbox", "--disable-dev-shm-usage"] : chromiumBin.args.filter(arg => arg !== "--disable-web-security"),
  headless: true,
});
const results = [];
const budgets = JSON.parse(await readFile(new URL("./performance-budgets.json", import.meta.url)));
const paths = [
  ["home", "/", "[data-landing-theme-root]"],
  ["category", "/danh-muc/chi-tiet/?" + new URLSearchParams({ slug: ids.category }), "main h1"],
  ["product", "/danh-muc/san-pham/?" + new URLSearchParams({ category: ids.category, slug: ids.product }), "main h1"],
  ["journal", "/tin-tuc/chi-tiet/?" + new URLSearchParams({ slug: ids.article }), "main h1"],
  ["cmsLogin", "/cms/login/", 'input[name="email"]'],
];
try {
  for (const [name, path, selector] of paths) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await context.route("**/*", route => route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await context.addInitScript(() => {
      window.lab = { lcpMs: null, cls: 0, interactionMs: null };
      let start = 0, previous = 0, shift = 0;
      const observe = (type, callback, options = {}) => {
        if (PerformanceObserver.supportedEntryTypes.includes(type)) {
          new PerformanceObserver(list => list.getEntries().forEach(callback)).observe({ type, buffered: true, ...options });
        }
      };
      observe("largest-contentful-paint", entry => { window.lab.lcpMs = entry.startTime; });
      observe("layout-shift", entry => {
        if (entry.hadRecentInput) return;
        if (entry.startTime - previous > 1000 || entry.startTime - start > 5000) { start = entry.startTime; shift = 0; }
        previous = entry.startTime;
        shift += entry.value;
        window.lab.cls = Math.max(window.lab.cls, shift);
      });
      observe("event", entry => {
        if (entry.interactionId) window.lab.interactionMs = Math.max(window.lab.interactionMs ?? 0, entry.duration);
      }, { durationThreshold: 16 });
    });
    const responses = new Set();
    const otherRoutePayloads = new Set();
    page.on("response", response => {
      const url = new URL(response.url());
      if (!response.ok() || url.origin !== origin) return;
      if (url.pathname.startsWith("/_next/static/") && url.pathname.endsWith(".js")) responses.add(url.pathname);
      if (name === "home" && url.pathname.slice(1).includes("/") && url.pathname.endsWith(".txt"))
        otherRoutePayloads.add(url.pathname);
    });
    assert.equal((await page.goto(origin + path)).status(), 200, name);
    const target = page.locator(selector).first();
    await target.waitFor();
    await page.waitForLoadState("networkidle");
    // Freeze the initial transfer before any interaction. A tap in the
    // middle of the home container can hit a promotional link and load a
    // second route; those bytes do not belong to the initial page.
    assert.equal(otherRoutePayloads.size, 0, "Home must not eagerly fetch another route payload: " + [...otherRoutePayloads].join(", "));
    const initialScripts = [...responses];
    const transferBytes = await page.evaluate(() =>
      performance.getEntriesByType("navigation").concat(performance.getEntriesByType("resource"))
        .reduce((total, entry) => total + (entry.transferSize ?? 0), 0));
    const initialUrl = page.url();
    // One representative input latency sample; not field INP.
    if (name === "cmsLogin") {
      await target.tap();
      await target.press("a");
    } else {
      await page.keyboard.press("Tab");
    }
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.equal(page.url(), initialUrl, "lab interaction must remain on the measured route");
    const metrics = await page.evaluate(() => window.lab);
    const scripts = await Promise.all(initialScripts.map(pathname => readFile(resolve(output, pathname.slice(1)))));
    const jsGzipBytes = scripts.reduce((total, file) => total + gzipSync(file).length, 0);
    assert.ok(jsGzipBytes > 0, name);
    assert.ok(metrics.lcpMs > 0, `No LCP observation: ${name}`);
    results.push({ name, ...metrics, transferBytes, jsGzipBytes });
    await context.close();
  }
  console.table(results);
  if (process.env.STATIC_PERFORMANCE_REPORT) {
    await writeFile(process.env.STATIC_PERFORMANCE_REPORT, JSON.stringify({ scope: "Chromium fixture; mobile lab only, 4x CPU; transfer uncompressed; observed interaction not field INP", routes: results }, null, 2) + "\n");
  }
  for (const { name, jsGzipBytes } of results) {
    assert.ok(jsGzipBytes <= budgets[name], `${name}: initial gzip JS ${jsGzipBytes} exceeds ${budgets[name]}`);
  }
} finally {
  await browser.close();
  server.close();
}
