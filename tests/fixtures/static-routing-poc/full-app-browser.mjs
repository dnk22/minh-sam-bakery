import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import chromiumBin from "@sparticuz/chromium";
import { staticServer } from "../../../scripts/serve-static.mjs";
import { ids, mockBackend } from "../full-static-backend.mjs";

const mock = mockBackend();
const proxyConfig = await readFile(new URL("../../../deploy/nginx/minhsambakery.conf.example", import.meta.url), "utf8");
const reportOnly = proxyConfig.match(/add_header Content-Security-Policy-Report-Only "([^"]+)"/)?.[1];
assert.ok(reportOnly, "staging report-only header must be present");
const server = await staticServer(process.env.STATIC_DIR ?? "../../../out", (req, res, url) => {
  if (!url.pathname.startsWith("/api/") && !url.pathname.startsWith("/uploads/"))
    res.setHeader("Content-Security-Policy-Report-Only", reportOnly);
  return mock.handle(req, res, url);
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? await chromiumBin.executablePath(),
  args: process.env.CHROMIUM_PATH ? ["--no-sandbox", "--disable-dev-shm-usage"] : chromiumBin.args.filter(arg => arg !== "--disable-web-security"),
  headless: true,
});
let checks = 0;
const report = label => { checks++; console.log(`PASS: ${label}`); };
const detail = (route, values) => route + "?" + new URLSearchParams(values);
const category = detail("/danh-muc/chi-tiet/", { slug: ids.category });
const product = detail("/danh-muc/san-pham/", { category: ids.category, slug: ids.product });
const article = detail("/tin-tuc/chi-tiet/", { slug: ids.article });
const preview = detail("/theme-preview/", { id: ids.theme });
const savedRefreshKey = "minhsam-cms-spa-refresh-v1";
const refreshPath = "/api/v1/auth/refresh";
const login = async tab => {
  await tab.locator('input[name="email"]').fill("bakery-fixture-person@example.test");
  await tab.locator('input[name="password"]').fill("fixture-only-password");
  await tab.getByRole("button", { name: /^Đăng nhập/ }).click();
  await tab.waitForURL(/\/cms\/(?!login)/);
};
const clonedTab = async tab => {
  // Simulate the browser's opener-copy case only; the application never uses
  // the opener channel for authentication or writes credentials to a new tab.
  const popup = tab.waitForEvent("popup");
  await tab.evaluate(() => { const win = window.open("about:blank"); if (win) win.opener = null; });
  return popup;
};
try {
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport });
    await context.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
    if (viewport.width < 1000) await context.addInitScript(() => {
      Object.defineProperty(navigator, "locks", { configurable: true, value: undefined });
    });
    await context.addInitScript(() => {
      window.bakeryPolicyReports = [];
      window.addEventListener("securitypolicyviolation", event => {
        if (event.disposition === "report") window.bakeryPolicyReports.push(event.effectiveDirective);
      });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(9_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const open = async path => assert.equal((await page.goto(base + path)).status(), 200);
    const heading = name => page.getByRole("heading", { name }).first().waitFor();
    await open("/");
    await page.locator("[data-landing-theme-root]").waitFor();
    const contact = page.locator("[data-floating-contact]");
    await contact.getByRole("link", { name: "Chat Zalo" }).waitFor();
    assert.equal(await contact.getByRole("link", { name: "Facebook" }).getAttribute("href"), "https://www.facebook.com/minhsambakery.vn");
    assert.equal(await contact.getByRole("link", { name: "Chat Zalo" }).getAttribute("href"), "https://zalo.me/0913561988");
    await contact.getByRole("button", { name: "Thu gọn liên hệ" }).click();
    assert.equal(await contact.getByRole("button", { name: "Mở kênh liên hệ" }).getAttribute("aria-expanded"), "false");
    await contact.getByRole("button", { name: "Mở kênh liên hệ" }).click();
    await contact.getByRole("link", { name: "Chat Zalo" }).waitFor();
    report(`Floating contact default open, links and toggle ${viewport.width}px`);
    await page.waitForFunction(() => window.bakeryPolicyReports.some(rule => rule.startsWith("script-src")));
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await open(category);
    await heading(/Danh mục Runtime Fixture/);
    await page.evaluate(() => { window.name = ""; window.staticNavigationSentinel = 42; });
    await page.locator(`a[href="${product}"]`).first().click();
    await heading("Bánh Vani Runtime Fixture");
    assert.equal(await page.evaluate(() => window.staticNavigationSentinel), 42, "client navigation replaced the document");
    await page.goBack(); await heading(/Danh mục Runtime Fixture/);
    await page.goForward(); await heading("Bánh Vani Runtime Fixture");
    await page.reload(); await heading("Bánh Vani Runtime Fixture");
    await page.locator('img[alt="Ảnh bánh"]').first().waitFor();
    await open(article); await heading("Nhật ký Runtime Fixture");
    await page.reload(); await heading("Nhật ký Runtime Fixture");
    await open("/tim-kiem/?q=vani");
    try { await page.getByText("Bánh Vani Runtime Fixture", { exact: true }).first().waitFor(); }
    catch (error) { console.error(await page.locator("main").innerText(), mock.seen.slice(-6), errors); throw error; }
    report(`Landing runtime identifiers, navigation, image and search ${viewport.width}px`);
    await open(detail("/tin-tuc/chi-tiet/", { slug: "missing" })); await heading("Không tìm thấy nội dung");
    mock.failPublic(true);
    await open(article); await heading("Chưa thể mở bài viết");
    mock.failPublic(false); await page.getByRole("button", { name: "Thử lại" }).click(); await heading("Nhật ký Runtime Fixture");
    report(`Missing vs outage and retry ${viewport.width}px`);
    if (viewport.width > 1000) {
      await open(category);
      const add = page.getByRole("button", { name: "Thêm Bánh Vani Runtime Fixture vào giỏ hàng" }).first();
      await add.click();
      let variants = page.getByRole("dialog", { name: "Chọn loại" });
      await variants.getByRole("radio", { name: /16 cm/ }).check();
      await variants.getByRole("button", { name: "Thêm vào giỏ" }).click();
      await add.click();
      variants = page.getByRole("dialog", { name: "Chọn loại" });
      await variants.getByRole("radio", { name: /20 cm/ }).check();
      await variants.getByRole("button", { name: /Tăng số lượng/ }).click();
      await variants.getByRole("button", { name: "Thêm vào giỏ" }).click();
      await open("/don-hang/");
      await page.getByRole("checkbox", { name: "Chọn tất cả sản phẩm trong giỏ" }).waitFor();
      await page.getByRole("checkbox", { name: "Chọn tất cả sản phẩm trong giỏ" }).uncheck();
      await page.getByRole("checkbox", { name: /Fixture 20 cm/ }).check();
      await page.getByRole("button", { name: "Thanh toán (1)" }).click();
      await page.waitForURL(/\/thanh-toan(?:\/|$)/);
      await page.locator('[data-checkout-field="fullName"]').fill("Người đặt thử");
      await page.locator('[data-checkout-field="phone"]').fill("0901234567");
      await page.locator('[data-checkout-field="receiveDate"]').fill("2030-01-02");
      await page.getByRole("button", { name: "Đặt hàng", exact: true }).click();
      await heading("Đơn đặt bánh đã được ghi nhận");
      await page.getByText("fixture-order-only", { exact: true }).waitFor();
      assert.equal(mock.seen.filter(item => item.path === "/api/v1/public/orders/create").length, 1);
      report("Two variants persisted in cart; selected quantity alone submitted; one synthetic pickup order");
    }
    const unauth = await context.request.get(base + "/cms/products/");
    const html = await unauth.text();
    assert.match(html, /Đang xác minh phiên đăng nhập/);
    assert.doesNotMatch(html, /Tài khoản kiểm thử|Bánh Vani Runtime Fixture/);
    await open(preview); await heading("Không tìm thấy nội dung");
    await open("/cms/login/?notice=logout");
    await page.locator('input[name="email"]').waitFor();
    assert.equal(await page.getByText("Bạn đã đăng xuất và phiên trên máy chủ đã được thu hồi.").count(), 0);
    await open("/cms/products/");
    try { await page.waitForURL(/\/cms\/login(?:\/|\?)/); }
    catch (error) { console.error(await page.locator("main").innerText(), mock.seen.slice(-6), errors); throw error; }
    await login(page);
    await page.waitForURL(/\/cms\/products\//);
    await page.getByText("Bánh Vani Runtime Fixture", { exact: true }).first().waitFor();
    assert.deepEqual(await context.cookies(), []);
    const stores = await page.evaluate(key => ({
      saved: sessionStorage.getItem(key),
      all: JSON.stringify({ cookie: document.cookie, local: { ...localStorage }, session: { ...sessionStorage }, url: location.href }),
      shared: JSON.stringify({ ...localStorage }),
    }), savedRefreshKey);
    assert.match(stores.saved, /bakery-fixture-refresh/);
    assert.doesNotMatch(stores.all, /bakery-fixture-access/);
    assert.doesNotMatch(stores.shared, /bakery-fixture-refresh/);
    mock.expireBearer();
    await page.reload();
    await page.getByText("Bánh Vani Runtime Fixture", { exact: true }).first().waitFor();
    assert.notEqual(await page.evaluate(key => sessionStorage.getItem(key), savedRefreshKey), stores.saved);
    if (viewport.width > 1000) {
      const routes = [
        ["/cms/", "/api/v1/reports/dashboard"],
        ["/cms/categories/", "/api/v1/categories"],
        ["/cms/orders/pending/", "/api/v1/orders"],
        ["/cms/orders/history/", "/api/v1/orders/history"],
        ["/cms/posts/", "/api/v1/posts"],
        ["/cms/themes/", "/api/v1/themes"],
        ["/cms/users/", "/api/v1/users"],
        ["/cms/banners/", "/api/v1/banners"],
        ["/cms/notifications/", "/api/v1/notifications"],
        ["/cms/system-configs/", "/api/v1/system-configs"],
        ["/cms/roles/", "/api/v1/roles"],
      ];
      for (const [route, endpoint] of routes) {
        const response = page.waitForResponse(result => new URL(result.url()).pathname === endpoint);
        await open(route);
        assert.equal((await response).status(), endpoint.endsWith("/roles") ? 403 : 200, endpoint);
        await page.getByRole("button", { name: "Mở menu tài khoản" }).waitFor();
      }
      await open("/cms/settings/appearance/");
      await page.getByRole("button", { name: "Mở menu tài khoản" }).waitFor();
      report("Twelve direct CMS screens and Backend-enforced role denial");
    }
    await open(preview);
    await page.getByText("Preview: Theme Runtime Fixture").waitFor();
    await open("/cms/products/");
    await page.getByRole("button", { name: "Mở menu tài khoản" }).waitFor();
    const fresh = await context.newPage();
    await fresh.goto(base + preview);
    await fresh.getByRole("heading", { name: "Không tìm thấy nội dung" }).waitFor();
    assert.equal(await fresh.evaluate(key => sessionStorage.getItem(key), savedRefreshKey), null);
    await fresh.close();
    if (viewport.width > 1000) {
      mock.denyProducts(true);
      const denied = page.waitForResponse(result => new URL(result.url()).pathname === "/api/v1/products" && result.status() === 403);
      await page.evaluate(() => window.dispatchEvent(new Event("focus")));
      await denied;
      await page.getByText("Bánh Vani Runtime Fixture", { exact: true }).first().waitFor({ state: "detached" });
      mock.denyProducts(false);
      report("Same-principal entitlement change removes cached products");
    }
    const second = await clonedTab(page);
    await second.goto(base + "/cms/products/");
    await second.getByText("Bánh Vani Runtime Fixture", { exact: true }).first().waitFor();
    mock.failLogout(viewport.width < 1000);
    await second.getByRole("button", { name: "Mở menu tài khoản" }).click();
    await second.getByRole("menuitem", { name: "Đăng xuất" }).click();
    await second.waitForURL(/notice=logout(?:$|&)/);
    await page.waitForURL(/\/cms\/login/);
    const notice = viewport.width > 1000 ? "Bạn đã đăng xuất và phiên trên máy chủ đã được thu hồi."
      : /chưa thể xác nhận thu hồi phiên/;
    await second.getByText(notice).waitFor();
    await second.reload(); await second.getByText(notice).waitFor();
    for (const tab of [page, second])
      assert.equal(await tab.evaluate(key => sessionStorage.getItem(key), savedRefreshKey), null);
    assert.deepEqual(await context.cookies(), []);
    mock.failLogout(false);
    assert.deepEqual(errors, []);
    report(`Confirmed/ambiguous bearer logout, local reload and cross-tab fencing ${viewport.width}px`);
    report(`SPA login, tab-only refresh storage, reload and same-tab protected preview ${viewport.width}px`);
    await context.close();
  }
  for (const useLocks of [true, false]) {
    const context = await browser.newContext();
    await context.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
    if (!useLocks) await context.addInitScript(() => Object.defineProperty(navigator, "locks", { configurable: true, value: undefined }));
    const page = await context.newPage();
    await page.goto(base + "/cms/products/");
    await login(page);
    await page.getByText("Bánh Vani Runtime Fixture", { exact: true }).first().waitFor();
    const second = await clonedTab(page);
    if (!useLocks) mock.failNextRefreshResponse();
    const wait = [page, second].map(tab => tab.waitForResponse(r => new URL(r.url()).pathname === refreshPath));
    await Promise.all([page.reload(), second.goto(base + "/cms/products/")]);
    const responses = await Promise.all(wait);
    assert.deepEqual(responses.map(response => response.status()).sort(), useLocks ? [200, 401] : [401, 503]);
    for (const [i, tab] of [page, second].entries()) {
      const status = responses[i].status();
      if (status === 200) {
        await tab.getByText("Bánh Vani Runtime Fixture", { exact: true }).first().waitFor();
        assert.ok(await tab.evaluate(key => sessionStorage.getItem(key), savedRefreshKey));
      } else {
        if (status === 401) await tab.waitForURL(/\/cms\/login/);
        else await tab.getByRole("heading", { name: "Hệ thống xác thực đang gián đoạn" }).waitFor();
        assert.equal(await tab.evaluate(key => sessionStorage.getItem(key), savedRefreshKey), null);
      }
    }
    if (!useLocks) {
      const before = mock.seen.filter(entry => entry.path === refreshPath).length;
      await Promise.all([page.reload(), second.reload()]);
      await Promise.all([page.waitForURL(/\/cms\/login/), second.waitForURL(/\/cms\/login/)]);
      assert.equal(mock.seen.filter(entry => entry.path === refreshPath).length, before);
    }
    await context.close();
    report(useLocks ? "Duplicate tab with Web Locks: one rotation, loser fails closed without invalidating the winner"
      : "Duplicate tab without Web Locks: Backend loses response, both fail closed with no replay");
  }
  const missing = await fetch(base + "/_next/static/missing.js");
  assert.equal(missing.status, 404);
  assert.doesNotMatch(missing.headers.get("content-type") ?? "", /html/);
  assert.equal((await fetch(base + "/missing-page/")).status, 404);
  assert.ok(mock.seen.some(entry => entry.path === "/api/v1/auth/refresh"));
  assert.ok(!mock.seen.some(entry => entry.path.startsWith("/api/cms")));
  report("Report-only CSP detects inline Next bootstrap without blocking hydration; static 404 and no BFF requests");
  console.log(`Full app smoke: ${checks} groups.`);
} finally {
  await browser.close();
  server.close();
}
