import { isCreateOrderInput } from "../../src/lib/contracts/order/order.schema.ts";
import { randomUUID } from "node:crypto";
import { createClassicThemeConfig } from "../../src/theme/presets/classic.ts";

const person = { id: "fixture-user", email: "bakery-fixture-person@example.test", fullName: "Tài khoản kiểm thử", status: "ACTIVE",
  role: { id: "fixture-role", code: "ADMIN", name: "Kiểm thử" }, permissions: ["themes.read", "products.read"] };
const date = "2026-12-01T00:00:00Z";
export const ids = { category: "bánh-fixture-mới", product: "bánh-vani-mới", article: "nhật-ký-mới", theme: "theme-fixture-after-build" };
const category = { id: "fixture-category", slug: ids.category, name: "Danh mục Runtime Fixture", status: "VISIBLE", sortOrder: 1, createdAt: date, updatedAt: date };
const product = { id: "fixture-product", categoryId: category.id, categorySlug: category.slug, categoryName: category.name, sku: "FIXTURE", name: "Bánh Vani Runtime Fixture",
  slug: ids.product, price: "120000", description: "Bánh kiểm thử sau build", status: "PUBLISHED", isFeatured: true, isBestSeller: false,
  images: [{ id: "fixture-img", url: "/uploads/fixture.png", alt: "Ảnh bánh", sortOrder: 1, isCover: true }],
  variants: [{ id: "fixture-variant", sku: "FIXTURE-V", size: "16 cm", style: "Vani", price: "120000", status: "ACTIVE", sortOrder: 1 },
    { id: "fixture-variant-big", sku: "FIXTURE-B", size: "20 cm", style: "Vani", price: "120000", status: "ACTIVE", sortOrder: 2 }],
  createdAt: date, updatedAt: date };
const post = { id: "fixture-post", title: "Nhật ký Runtime Fixture", slug: ids.article, content: "<p>Nội dung kiểm thử sau build.</p>",
  status: "PUBLISHED", showOnLanding: false, author: { id: person.id, fullName: "Tác giả kiểm thử" }, createdAt: date, updatedAt: date, publishedAt: date };
const config = createClassicThemeConfig();
const theme = { id: ids.theme, name: "Theme Runtime Fixture", code: "fixture", isActive: true, config, createdAt: date, updatedAt: date };
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l24AAAAASUVORK5CYII=", "base64");
const page = items => ({ items, pagination: { page: 1, limit: 20, total: items.length, totalPages: 1 } });

export function mockBackend() {
  const sessions = new Map();
  const bearer = new Set();
  const seen = [];
  let outage = false;
  let identity = person;
  let dropRefreshReply = false;
  let rejectLogout = false;
  const token = () => {
    const accessToken = "bakery-fixture-access-" + randomUUID();
    bearer.add(accessToken);
    return { accessToken, expiresIn: "15m" };
  };
  return {
    seen,
    failPublic(value) { outage = value; },
    expireBearer() { bearer.clear(); },
    denyProducts(value) {
      identity = value ? { ...person, role: { id: "fixture-viewer", code: "VIEWER", name: "Chỉ xem" }, permissions: [] } : person;
    },
    failNextRefreshResponse() { dropRefreshReply = true; },
    failLogout(value) { rejectLogout = value; },
    async handle(request, response, url) {
      const path = decodeURIComponent(url.pathname);
      if (!path.startsWith("/api/") && !path.startsWith("/uploads/")) return false;
      seen.push({ path, method: request.method });
      const reply = (status, data, headers = {}) => {
        response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers });
        response.end(JSON.stringify({ code: status, message: status < 300 ? "OK" : "Fixture rejection", data }));
        return true;
      };
      const origin = (request.socket.encrypted ? "https://" : "http://") + request.headers.host;
      if (request.method === "POST" && path !== "/api/v1/public/filter" && request.headers.origin !== origin) { seen.at(-1).originCheck = request.headers.origin ?? "(missing)"; return reply(403, null); }
      if (path.startsWith("/uploads/")) {
        if (path !== "/uploads/fixture.png" && (!request.headers.authorization || !bearer.has(request.headers.authorization.slice(7)))) return reply(401, null);
        response.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "no-store" }).end(png);
        return true;
      }
      if (path.startsWith("/api/v1/public/")) {
        if (outage) return reply(503, null);
        const route = path.slice("/api/v1/public".length);
        if (route === "/categories") return reply(200, page([category]));
        if (route === `/categories/${ids.category}/products`) return reply(200, page([product]));
        if (route === `/products/${ids.category}/${ids.product}`) return reply(200, product);
        if (route.endsWith("/related") || route.endsWith("/related-other")) return reply(200, page([]));
        if (route === "/posts") return reply(200, page([post]));
        if (route === `/posts/${ids.article}`) return reply(200, post);
        if (route === "/theme") return reply(200, theme);
        if (route === "/banners") return reply(200, []);
        if (route === "/filter") return reply(200, { products: [product], pagination: page([product]).pagination, categories: [category], posts: [], suggestions: [] });
        if (route === "/orders/create" && request.method === "POST") {
          let raw = "";
          for await (const chunk of request) raw += chunk;
          let input;
          try { input = JSON.parse(raw); } catch { return reply(400, null); }
          if (!isCreateOrderInput(input) || input.items.length !== 1 || (input.items[0].productId !== product.id || input.items[0].variantId !== "fixture-variant-big" || input.items[0].quantity !== 2)) return reply(422, null);
          const line = input.items[0];
          const total = String(120000 * line.quantity);
          return reply(201, { ...input, id: "fixture-order-only", status: "PENDING_CONFIRMATION", totalAmount: total,
            items: [{ ...line, id: "fixture-line", productName: product.name, productSku: product.sku, variantSku: "FIXTURE-V", size: "20 cm", style: "Vani", unitPrice: "120000", lineTotal: total }],
            createdAt: date, updatedAt: date });
        }
        if (route === "/p-con/qr") return reply(200, { key: "QR_PAYMENT", value: JSON.stringify({
          accountNumber: "00000", accountHolder: "FIXTURE ONLY", bankName: "Test Bank", bankBranch: "Test", qrImageUrl: "/uploads/fixture.png",
        }) });
        return reply(404, null);
      }
      const cookie = /(?:^|; )fixture_session=([^;]+)/.exec(request.headers.cookie ?? "")?.[1];
      const cookieHeader = value => ({ "Set-Cookie": `fixture_session=${value}; Path=/api/v1/auth; HttpOnly; Secure; SameSite=Strict` });
      if (path === "/api/v1/auth/login") {
        let raw = "";
        for await (const chunk of request) raw += chunk;
        let credentials;
        try { credentials = JSON.parse(raw); } catch { return reply(400, null); }
        if (credentials.email !== person.email || credentials.password !== "fixture-only-password") return reply(401, null);
        const sessionId = randomUUID();
        sessions.set(sessionId, person);
        return reply(200, { ...token(), user: person }, cookieHeader(sessionId));
      }
      if (path === "/api/v1/auth/refresh") {
        if (!cookie || !sessions.has(cookie)) return reply(401, null);
        sessions.delete(cookie);
        const sessionId = randomUUID();
        sessions.set(sessionId, person);
        if (dropRefreshReply) {
          dropRefreshReply = false;
          return reply(503, null); // Simulate a gateway losing the committed rotation response.
        }
        return reply(200, token(), cookieHeader(sessionId));
      }
      if (path === "/api/v1/auth/logout") {
        if (rejectLogout) return reply(503, null);
        const revoked = cookie ? sessions.delete(cookie) : false;
        bearer.clear();
        return reply(200, { revoked }, { "Set-Cookie": "fixture_session=; Path=/api/v1/auth; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });
      }
      if (!bearer.has(request.headers.authorization?.slice(7))) return reply(401, null);
      if (path === "/api/v1/auth/me") return reply(200, identity);
      if (path === `/api/v1/themes/${ids.theme}`) return reply(200, theme);
      if (path === "/api/v1/notifications/unread-count") return reply(200, { count: 0 });
      if (path === "/api/v1/reports/dashboard") return reply(200, {
        summary: { totalRevenue: "0", totalOrders: 0, completedOrders: 0, averageOrderValue: "0" },
        ordersByStatus: [], revenueByDay: [], revenueByMonth: [], topProducts: [],
      });
      if (path === "/api/v1/roles") return reply(403, null);
      if (path === "/api/v1/products") return identity === person ? reply(200, page([product])) : reply(403, null);
      if (path === "/api/v1/themes") return reply(200, page([theme]));
      if (path === "/api/v1/posts") return reply(200, page([]));
      if (["/api/v1/orders", "/api/v1/orders/history", "/api/v1/categories", "/api/v1/users", "/api/v1/banners", "/api/v1/system-configs", "/api/v1/notifications", "/api/v1/permissions"].includes(path)) return reply(200, page([]));
      return reply(404, null);
    },
  };
}
