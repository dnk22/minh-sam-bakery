import { createHash } from "node:crypto";
import { lstat, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const routes = [
  "", "cms", "cms/login", "cms/products", "cms/categories", "cms/orders/pending",
  "cms/orders/delivery", "cms/orders/completed", "cms/orders/history", "cms/posts",
  "cms/posts/new", "cms/posts/chi-tiet", "cms/themes", "cms/banners", "cms/settings",
  "cms/roles", "cms/users", "cms/notifications", "cms/system-configs", "cms/qr-payment",
  "danh-muc", "danh-muc/chi-tiet", "danh-muc/san-pham", "tin-tuc", "tin-tuc/chi-tiet",
  "tim-kiem", "theme-preview", "don-hang", "thanh-toan", "ve-minh-sam",
];
const root = process.argv[2] || "out";
for (const route of routes) {
  for (const file of ["index.html", "index.txt"]) {
    const content = await readFile(join(root, route, file), "utf8");
    if (!content.length) throw new Error(`Empty static entry: ${route}/${file}`);
    if (file === "index.html" && route.startsWith("cms") && route !== "cms/login" &&
        !content.includes("Đang xác minh phiên đăng nhập")) throw new Error(`Auth shell missing: ${route}`);
  }
}
await readFile(join(root, "404.html"));
const files = [];
let bytes = 0;
for (const path of (await readdir(root, { recursive: true })).sort()) {
  const info = await lstat(join(root, path));
  if (info.isDirectory()) continue;
  if (!info.isFile() || /(?:^|\/)(?:\.env[^/]*|node_modules|\.next|api)(?:\/|$)/.test(path)) {
    throw new Error(`Unexpected export entry: ${path}`);
  }
  const content = await readFile(join(root, path));
  if (/\.(?:html|js|txt|json)$/.test(path) &&
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|fixture-session-secret|bakery-fixture-(?:access|refresh)|bakery-fixture-person@example\.test/.test(content.toString())) {
    throw new Error(`Fixture or credential in export: ${path}`);
  }
  if (path.endsWith(".js") && content.includes("/api/cms/")) throw new Error(`Legacy BFF route in static bundle: ${path}`);
  bytes += info.size;
  files.push({ path, sha256: createHash("sha256").update(content).digest("hex") });
}
if (!files.some(entry => /^_next\/static\/.+\.js$/.test(entry.path))) throw new Error("Missing Next static bundles");
const fixture = process.env.STATIC_ARTIFACT_KIND === "fixture";
const candidate = process.env.STATIC_ARTIFACT_KIND === "staging-candidate-unpublished";
const candidateOrigin = candidate ? new URL(process.env.APPROVED_STAGING_ORIGIN) : null;
if (candidateOrigin && (candidateOrigin.protocol !== "https:" ||
    candidateOrigin.origin !== process.env.APPROVED_STAGING_ORIGIN ||
    /^(?:www\.)?minhsambakery\.vn$/.test(candidateOrigin.hostname))) {
  throw new Error("Expected an isolated candidate HTTPS origin");
}
const manifest = { sha: process.env.GITHUB_SHA ?? null,
  artifactKind: fixture ? "fixture" : candidate ? "staging-candidate-unpublished" : "validation-only",
  ...(fixture ? { publicConfig: { api: "same-origin", auth: "spa-bearer-loopback-only", checkout: "loopback-only" }, productionReady: false } : {}),
  ...(candidateOrigin ? { publicConfig: { origin: candidateOrigin.origin, api: "same-origin", auth: "spa-bearer", checkout: "verified-backend" }, productionReady: false } : {}),
  count: files.length, bytes, files };
if (process.env.STATIC_MANIFEST_PATH) await writeFile(process.env.STATIC_MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n");
console.log(`Static output verified: ${files.length} files, ${bytes} bytes, ${routes.length} HTML/RSC entrypoints.`);
