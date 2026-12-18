import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { request } from "node:https";
import { createServer as portServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { mockBackend } from "../tests/fixtures/full-static-backend.mjs";

const nginx = process.env.NGINX_BIN || "nginx";
const scratch = await mkdtemp(join(tmpdir(), "bakery-nginx-"));
const mock = mockBackend({ trustedLoopbackProxy: true });
const upstream = createServer(async (req, res) => {
  if (req.url?.startsWith("/api/v1/auth/")) {
    res.setHeader("X-Fixture-Forwarded-Scheme", req.headers["x-forwarded-proto"] ?? "");
    await mock.handle(req, res, new URL(req.url, "https://fixture.invalid"));
    return;
  }
  if (req.url === "/uploads/protected.png" && req.headers.authorization === "Bearer disposable-media-fixture") {
    assert.equal(req.headers.cookie, undefined, "private media proxy must discard cookies");
    res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "public", "Set-Cookie": "untrusted-source=fixture" });
    res.end(Buffer.from("89504e470d0a1a0a", "hex"));
    return;
  }
  const auth = req.url === "/api/v1/auth/me";
  const code = auth || req.url?.startsWith("/uploads/") ? 401 : 200;
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" });
  res.end(JSON.stringify({ code, data: { forwarded: req.headers["x-forwarded-proto"], url: req.url } }));
});
const reserved = portServer().listen(0, "127.0.0.1");
await once(reserved, "listening");
const sslPort = reserved.address().port;
await new Promise(done => reserved.close(done));
upstream.listen(0, "127.0.0.1");
await once(upstream, "listening");

let child;
try {
  const cert = join(scratch, "cert.pem");
  const key = join(scratch, "key.pem");
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost",
    "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1", "-keyout", key, "-out", cert], { stdio: "ignore" });
  const template = (await readFile("deploy/nginx/minhsambakery.conf.example", "utf8"))
    .replace(/server \{\s*listen 80;[\s\S]*?\n\}/, "")
    .replace("listen 443 ssl;", `listen 127.0.0.1:${sslPort} ssl;`)
    .replace("BACKEND_PRIVATE_HOST:BACKEND_PRIVATE_PORT", `127.0.0.1:${upstream.address().port}`)
    .replace("TLS_CERTIFICATE_PATH", cert).replace("TLS_PRIVATE_KEY_PATH", key)
    .replace("/srv/minhsambakery/current/out", resolve("out"))
    .replace('# if ($bakery_legacy_target != "") { return 302 $bakery_legacy_target; }',
      'if ($bakery_legacy_target != "") { return 302 $bakery_legacy_target; }');
  const redirects = await readFile("deploy/nginx/legacy-content-routes.conf.example", "utf8");
  const conf = join(scratch, "nginx.conf");
  await writeFile(conf, `pid ${scratch}/nginx.pid;
error_log stderr warn;
events {}
http {
  access_log off;
  client_body_temp_path ${scratch}/body;
  proxy_temp_path ${scratch}/proxy;
  fastcgi_temp_path ${scratch}/fastcgi;
  uwsgi_temp_path ${scratch}/uwsgi;
  scgi_temp_path ${scratch}/scgi;
  types { text/html html; text/plain txt; text/javascript js; text/css css; }
  ${redirects}
  ${template}
}
`);
  execFileSync(nginx, ["-p", scratch, "-c", conf, "-t"], { stdio: "inherit" });
  child = spawn(nginx, ["-p", scratch, "-c", conf, "-g", "daemon off;"], { stdio: "inherit" });
  const ca = await readFile(cert);
  const send = (path, headers = {}, data) => new Promise((done, fail) => {
    const body = data ? JSON.stringify(data) : undefined;
    const req = request({ hostname: "127.0.0.1", port: sslPort, path, method: body ? "POST" : "GET", ca, servername: "localhost", headers: { ...(body ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) } : {}), ...headers, Host: "minhsambakery.vn" } }, res => {
      const chunks = [];
      res.on("data", chunk => chunks.push(chunk));
      res.on("end", () => done({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
    });
    req.on("error", fail); req.end(body);
  });
  const get = (path, headers) => send(path, headers);
  for (let attempt = 0;; attempt++) {
    try { await get("/"); break; }
    catch (error) { if (attempt >= 20 || child.exitCode !== null) throw error; await new Promise(r => setTimeout(r, 100)); }
  }
  assert.equal((await get("/cms/products/")).status, 200);
  assert.equal((await get("/danh-muc/chi-tiet/index.txt")).status, 200);
  const legacy = await get("/danh-muc/b%C3%A1nh/san-pham-moi?ref=qa");
  assert.equal(legacy.status, 302);
  assert.match(legacy.headers.location, /\/danh-muc\/san-pham\/\?category=b%C3%A1nh&slug=san-pham-moi&ref=qa$/);
  assert.equal((await get("/theme-preview/123")).status, 302);
  assert.equal((await get("/cms/posts/new/?source=toolbar")).status, 200);
  assert.doesNotMatch((await get("/cms/posts/new")).headers.location ?? "", /chi-tiet/);
  const post = await get("/cms/posts/post-123/?source=toolbar");
  assert.equal(post.status, 302);
  assert.match(post.headers.location, /id=post-123&source=toolbar$/);
  const me = await get("/api/v1/auth/me");
  assert.equal(me.status, 401);
  assert.equal(me.headers["cache-control"], "no-store");
  assert.equal(me.headers["x-fixture-forwarded-scheme"], "https");
  const authPath = operation => "/api/v1/auth/" + operation;
  const origin = "https://minhsambakery.vn";
  const loginData = { email: "bakery-fixture-person@example.test", password: "fixture-only-password" };
  assert.equal((await send(authPath("login"), { Origin: "https://untrusted.example" }, loginData)).status, 403);
  const login = await send(authPath("login"), { Origin: origin }, loginData);
  assert.equal(login.status, 200);
  assert.equal(login.headers["set-cookie"], undefined);
  assert.equal(login.headers["cache-control"], "no-store");
  const initial = JSON.parse(login.body).data;
  assert.equal((await get(authPath("me"), { Authorization: "Bearer " + initial.accessToken })).status, 200);
  const refresh = await send(authPath("refresh"), { Origin: origin }, { refreshToken: initial.refreshToken });
  assert.equal(refresh.status, 200);
  const rotated = JSON.parse(refresh.body).data;
  assert.notEqual(rotated.refreshToken, initial.refreshToken);
  assert.equal((await send(authPath("refresh"), { Origin: origin }, { refreshToken: initial.refreshToken })).status, 401);
  const revoked = await send(authPath("logout"), { Origin: origin, Authorization: "Bearer " + rotated.accessToken },
    { refreshToken: rotated.refreshToken });
  assert.equal(revoked.status, 200);
  assert.equal(JSON.parse(revoked.body).data.revoked, true);
  assert.equal((await get(authPath("me"), { Authorization: "Bearer " + rotated.accessToken })).status, 401);
  const protectedImage = await get("/uploads/protected.png");
  assert.equal(protectedImage.status, 401);
  assert.match(protectedImage.headers["content-security-policy"], /sandbox; default-src 'none'/);
  const acceptedMedia = await get("/uploads/protected.png", { Authorization: "Bearer disposable-media-fixture", Cookie: "fixture=kept-local" });
  assert.equal(acceptedMedia.status, 200);
  assert.equal(acceptedMedia.headers["content-type"], "image/png");
  assert.equal(acceptedMedia.headers["cache-control"], "no-store");
  assert.equal(acceptedMedia.headers["set-cookie"], undefined);
  const api = await get("/api/v1/public/categories?page=2");
  assert.match(api.body, /"url":"\/api\/v1\/public\/categories\?page=2"/);
  const excluded = await get("/api/internal");
  assert.equal(excluded.status, 404);
  assert.match(excluded.headers["content-type"], /application\/json/);
  assert.equal((await get("/not-a-page/")).status, 404);
  const asset = await get("/_next/static/not-found.js");
  assert.equal(asset.status, 404);
  assert.match(asset.headers["content-type"], /text\/plain/);
  assert.doesNotMatch(asset.body, /__next|Minh Sâm/);
  const js = (await readdir("out/_next/static", { recursive: true })).find(path => path.endsWith(".js"));
  assert.match((await get("/_next/static/" + js)).headers["cache-control"], /immutable/);
  assert.match((await get("/")).headers["content-security-policy"], /object-src 'none'/);
  assert.match((await get("/")).headers["content-security-policy-report-only"], /script-src 'self'/);
  console.log("Nginx HTTPS static integration PASS: routes/RSC, 302, forwarding, bearer JSON refresh/revocation, Origin, asset/API/cache and 404 separation.");
} finally {
  if (child && child.exitCode === null) { child.kill(); await once(child, "exit"); }
  await new Promise(done => upstream.close(done));
  await rm(scratch, { recursive: true, force: true });
}
