import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { appendFile, chmod, cp, mkdtemp, readFile, readdir, readlink, rm, writeFile } from "node:fs/promises";
import { request } from "node:https";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pointRelease, stageRelease } from "./static-release-pointer.mjs";

const nginx = process.env.NGINX_BIN || "nginx";
const source = resolve(process.argv[2] ?? "out");
const scratch = await mkdtemp(join(tmpdir(), "bakery-release-"));
const releaseRoot = join(scratch, "host");
const previous = "a".repeat(40);
const candidate = "b".repeat(40);
let server;

async function freePort() {
  const reserved = createServer().listen(0, "127.0.0.1");
  await once(reserved, "listening");
  const { port } = reserved.address();
  await new Promise((done, fail) => reserved.close(error => error ? fail(error) : done()));
  return port;
}

async function fixture(commit, update) {
  const artifact = join(scratch, commit);
  const out = join(artifact, "out");
  await cp(source, out, { recursive: true });
  if (update) await update(out);
  const manifest = join(artifact, "manifest.json");
  execFileSync(process.execPath, ["scripts/verify-static-output.mjs", out], {
    env: { ...process.env, GITHUB_SHA: commit, STATIC_MANIFEST_PATH: manifest },
    stdio: "inherit",
  });
  return { artifact, digest: createHash("sha256").update(await readFile(manifest)).digest("hex") };
}

try {
  await chmod(scratch, 0o755);
  const first = await fixture(previous);
  // Two deliberately distinguishable builds in a loopback-only rehearsal.
  const oldAsset = (await readdir(join(source, "_next/static"), { recursive: true }))
    .find(path => path.endsWith(".js"));
  assert(oldAsset, "An actual old Next asset is required");
  const newAsset = "rehearsal-candidate-a4aef8.js";
  const second = await fixture(candidate, async out => {
    await appendFile(join(out, "index.html"), "\n<!-- local candidate rehearsal -->\n");
    await rm(join(out, "_next/static", oldAsset));
    await writeFile(join(out, "_next/static", newAsset), "/* candidate-only synthetic cache probe */");
  });
  await stageRelease(releaseRoot, first.artifact, previous, first.digest);
  await pointRelease(releaseRoot, previous, first.digest);
  const port = await freePort();
  const upstreamPort = await freePort();
  const cert = join(scratch, "cert.pem");
  const key = join(scratch, "key.pem");
  execFileSync("openssl", [
    "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost",
    "-addext", "subjectAltName=DNS:localhost", "-keyout", key, "-out", cert,
  ], { stdio: "ignore" });

  const template = (await readFile("deploy/nginx/minhsambakery.conf.example", "utf8"))
    .replace(/server \{\s*listen 80;[\s\S]*?\n\}/, "")
    .replace("listen 443 ssl;", `listen 127.0.0.1:${port} ssl;`)
    .replace("BACKEND_PRIVATE_HOST:BACKEND_PRIVATE_PORT", `127.0.0.1:${upstreamPort}`)
    .replace("TLS_CERTIFICATE_PATH", cert).replace("TLS_PRIVATE_KEY_PATH", key)
    .replace("/srv/minhsambakery/current/out", join(releaseRoot, "current/out"))
    .replace("location /_next/static/ {", `location /_next/static/ {\n        root ${join(releaseRoot, "assets")};`);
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
  types { text/html html; text/javascript js; }
  ${template}
}
`);
  execFileSync(nginx, ["-p", scratch, "-c", conf, "-t"], { stdio: "inherit" });
  server = spawn(nginx, ["-p", scratch, "-c", conf, "-g", "daemon off;"], { stdio: "inherit" });
  const ca = await readFile(cert);
  const get = path => new Promise((done, fail) => {
    const req = request({
      hostname: "127.0.0.1", port, path, ca, servername: "localhost",
      headers: { Host: "minhsambakery.vn" },
    }, response => {
      const chunks = [];
      response.on("data", chunk => chunks.push(chunk));
      response.on("end", () => done({
        status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks),
      }));
      response.on("error", fail);
    });
    req.setTimeout(3_000, () => req.destroy(new Error("Nginx smoke request timed out")));
    req.on("error", fail);
    req.end();
  });
  let original;
  for (let attempt = 0;; attempt++) {
    try { original = await get("/"); break; }
    catch (error) {
      if (attempt >= 20 || server.exitCode !== null) throw error;
      await new Promise(done => setTimeout(done, 100));
    }
  }

  assert.equal(original.status, 200);
  assert.match(original.headers["cache-control"], /no-cache/);
  const old = await get("/_next/static/" + oldAsset);
  assert.equal(old.status, 200);
  assert.match(old.headers["cache-control"], /immutable/);
  assert.equal((await get("/_next/static/" + newAsset)).status, 404);

  await assert.rejects(stageRelease(releaseRoot, second.artifact, candidate, "0".repeat(64)), /Untrusted release manifest/);
  assert.equal(await readlink(join(releaseRoot, "current")), `releases/${previous}`);
  await stageRelease(releaseRoot, second.artifact, candidate, second.digest);
  await pointRelease(releaseRoot, candidate, second.digest);
  const changed = await get("/");
  assert.equal(changed.status, 200);
  assert.match(changed.body.toString(), /local candidate rehearsal/);
  assert.equal((await get("/cms/products/")).status, 200);
  assert.deepEqual((await get("/_next/static/" + oldAsset)).body, old.body);
  const newFile = await get("/_next/static/" + newAsset);
  assert.equal(newFile.status, 200);
  assert.match(newFile.headers["cache-control"], /immutable/);

  await pointRelease(releaseRoot, previous, first.digest);
  assert.deepEqual((await get("/")).body, original.body);
  assert.deepEqual((await get("/_next/static/" + newAsset)).body, newFile.body);
  assert.equal((await get("/_next/static/not-found-rehearsal.js")).status, 404);
  console.log("Local static release rehearsal PASS: checksum denial, nginx -t, atomic A→B→A, unchanged old/new cached asset bytes.");
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    server.kill();
    await once(server, "exit");
  }
  await rm(scratch, { recursive: true, force: true });
}
