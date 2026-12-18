import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const types = {
  html: "text/html; charset=utf-8", txt: "text/plain; charset=utf-8", json: "application/json",
  js: "text/javascript", css: "text/css", woff2: "font/woff2", svg: "image/svg+xml", ico: "image/x-icon",
  webp: "image/webp", avif: "image/avif", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", xml: "application/xml",
};

export async function staticServer(rootPath, handleFixture) {
  const root = await realpath(rootPath);
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (handleFixture && await handleFixture(request, response, url)) return;
      if (!["GET", "HEAD"].includes(request.method)) { response.writeHead(405).end(); return; }
      const path = decodeURIComponent(url.pathname);
      if (/[\\\u0000-\u001f]/.test(path) || path.split("/").some(part => part.startsWith("."))) {
        response.writeHead(404).end(); return;
      }
      const candidate = resolve(root, "." + path);
      if (!candidate.startsWith(root + sep) && candidate !== root) { response.writeHead(404).end(); return; }
      const info = await stat(candidate).catch(() => null);
      if (info?.isDirectory() && !url.pathname.endsWith("/")) {
        response.writeHead(308, { Location: url.pathname + "/" + url.search }).end(); return;
      }
      let file = info?.isDirectory() ? resolve(candidate, "index.html") : candidate;
      const exists = await stat(file).catch(() => null);
      const status = exists?.isFile() ? 200 : 404;
      if (status === 404) {
        if (url.pathname.startsWith("/api/") || path.includes(".") || url.pathname.startsWith("/_next/")) {
          response.writeHead(404, { "Content-Type": "text/plain" }).end("Not found"); return;
        }
        file = resolve(root, "404.html");
      }
      const actualFile = await realpath(file);
      if (!actualFile.startsWith(root + sep)) { response.writeHead(404).end(); return; }
      response.writeHead(status, {
        "Content-Type": types[actualFile.split(".").at(-1)] ?? "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": url.pathname.startsWith("/_next/static/") ? "public, max-age=31536000, immutable" : "no-cache",
      });
      if (request.method === "HEAD") response.end();
      else createReadStream(actualFile).on("error", () => response.destroy()).pipe(response);
    } catch {
      if (response.headersSent) response.destroy();
      else response.writeHead(400, { "Content-Type": "text/plain" }).end("Invalid request");
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await staticServer("out");
  server.listen(Number(process.env.PORT || 4173), "127.0.0.1", () => console.log("Static preview listening:", server.address()));
}
