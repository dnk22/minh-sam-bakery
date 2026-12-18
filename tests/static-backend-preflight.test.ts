import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";

const frontend = "https://shop.example.test";

for (const allowCredentials of [true, false]) {
  test(`static Backend admission is read-only; credentialed CORS = ${allowCredentials}`, async (t) => {
    const requests: string[] = [];
    const backend = createServer((req, res) => {
      requests.push(req.method ?? "");
      res.setHeader("Access-Control-Allow-Origin", frontend);
      if (allowCredentials) res.setHeader("Access-Control-Allow-Credentials", "true");
      if (req.method === "OPTIONS") {
        res.setHeader("Access-Control-Allow-Methods", "GET, POST");
        res.setHeader("Access-Control-Allow-Headers", "authorization, content-type");
        res.writeHead(204).end();
      } else {
        const status = req.url === "/api/v1/auth/me" ? 401 : 200;
        res.writeHead(status, { "Content-Type": "application/json" }).end("{}");
      }
    });
    t.after(() => new Promise<void>((resolve, reject) => {
      backend.close((error) => error ? reject(error) : resolve());
    }));
    backend.listen(0, "127.0.0.1");
    await once(backend, "listening");
    const address = backend.address();
    assert.ok(address && typeof address === "object");
    const proc = spawn(
      process.execPath,
      ["--no-warnings", "--experimental-strip-types", "scripts/check-static-backend.mjs", frontend],
      {
        env: {
          ...process.env,
          NODE_USE_ENV_PROXY: "0",
          NEXT_PUBLIC_BACKEND_BASE_URL: `http://127.0.0.1:${address.port}`,
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    const logs: string[] = [];
    proc.stdout.on("data", (data) => logs.push(String(data)));
    proc.stderr.on("data", (data) => logs.push(String(data)));
    const [code] = await once(proc, "close");
    assert.equal(code, allowCredentials ? 0 : 1, logs.join(""));
    assert.equal(requests.filter((method) => method === "GET").length, 2);
    assert.equal(requests.filter((method) => method === "OPTIONS").length, 6);
    assert.equal(logs.join("").includes("credentialed CORS not enabled"), !allowCredentials);
  });
}
