import assert from "node:assert/strict";
import { test } from "node:test";
import { browserApiBase, createBrowserApi } from "../src/lib/api/browser-client.ts";
import { buildBrowserApiUrl } from "../src/lib/api/transport.ts";

const apiPath = "/api/v1/public/categories";
const validate = (data: unknown): data is string => typeof data === "string";
const reply = (status = 200) => Response.json({ code: status, message: "test", data: "sample" }, { status });
const opts = { path: apiPath, validate };

test("default sends a relative API path and preserves query encoding; override must be an origin", () => {
  assert.equal(browserApiBase(""), "");
  assert.equal(browserApiBase("https://api.example.test/"), "https://api.example.test");
  assert.equal(buildBrowserApiUrl("", apiPath, { tag: ["một", "hai"], count: 0 }), apiPath + "?tag=m%E1%BB%99t&tag=hai&count=0");
  assert.throws(() => browserApiBase("https://api.example.test/not-origin"), /configuration/);
  for (const path of ["//outside.test/api/v1/items", "/api/v1/../internal", "/api/v1/a%2f..%2fadmin", "/api/v1/a?x=y"]) {
    assert.throws(() => buildBrowserApiUrl("", path), /configuration/);
  }
});

test("public and bearer calls omit cookies; identity never caches or follows redirects", async () => {
  const requests: { url: string; init?: RequestInit }[] = [];
  const api = createBrowserApi({ baseUrl: "", recoverSession: async () => null, fetchImpl: async (url, init) => {
    requests.push({ url: String(url), init });
    return reply();
  } });
  await api.publicRequest(opts);
  await api.identifySession({ path: "/api/v1/auth/me", validate }, "fixture-only");
  assert.equal(requests[0].url, apiPath);
  assert.equal(requests[0].init?.credentials, "omit");
  assert.equal(requests[1].init?.credentials, "omit");
  assert.equal(requests[1].init?.cache, "no-store");
  assert.equal(requests[1].init?.redirect, "error");
});

test("concurrent 401 reads use one recovery; another 401 is terminal; writes are never retried", async () => {
  let recoveries = 0;
  let mutations = 0;
  const api = createBrowserApi({
    baseUrl: "",
    recoverSession: async () => { recoveries++; return { accessToken: "fresh" }; },
    fetchImpl: async (_url, init) => {
      if (init?.method === "POST") { mutations++; return reply(401); }
      return new Headers(init?.headers).get("Authorization") === "Bearer fresh" ? reply() : reply(401);
    },
  });
  await assert.rejects(api.authenticated(opts), /http/);
  api.setSession({ accessToken: "expired" });
  const results = await Promise.all([api.authenticated(opts), api.authenticated(opts)]);
  assert.deepEqual(results.map((result) => result.data), ["sample", "sample"]);
  assert.equal(recoveries, 1);
  await assert.rejects(api.authenticated({ ...opts, method: "POST", body: {} }), /http/);
  assert.equal(mutations, 1);
  assert.equal(recoveries, 1);

  const repeated = createBrowserApi({ baseUrl: "", recoverSession: async () => {
    recoveries++; return { accessToken: "still-expired" };
  }, fetchImpl: async () => reply(401) });
  repeated.setSession({ accessToken: "expired" });
  await assert.rejects(repeated.authenticated(opts), /http/);
  assert.equal(recoveries, 2);
});

test("logout fences a pending protected read and ignores a late recovery reply", async () => {
  let releaseRead!: (response: Response) => void;
  let releaseRecovery!: (value: { accessToken: string }) => void;
  const read = new Promise<Response>((resolve) => { releaseRead = resolve; });
  const recovery = new Promise<{ accessToken: string }>((resolve) => { releaseRecovery = resolve; });
  const api = createBrowserApi({ baseUrl: "", recoverSession: () => recovery, fetchImpl: () => read });
  api.setSession({ accessToken: "before" });
  const readPromise = api.authenticated(opts);
  const recoverPromise = api.recover();
  api.clearSession();
  releaseRead(reply());
  releaseRecovery({ accessToken: "late" });
  await assert.rejects(readPromise, /aborted/);
  assert.equal(await recoverPromise, null);
  await assert.rejects(api.authenticated(opts), /http/);
});

test("protected media never attaches a bearer to external URLs and rejects active MIME", async () => {
  let mime = "text/html";
  const seen: string[] = [];
  const api = createBrowserApi({ baseUrl: "", recoverSession: async () => null,
    fetchImpl: async (request, init) => {
      seen.push(String(request));
      assert.equal(init?.credentials, "omit");
      assert.equal(init?.redirect, "error");
      assert.equal(new Headers(init?.headers).get("authorization"), "Bearer fixture-only");
      return new Response("sample", { headers: { "content-type": mime } });
    },
  });
  api.setSession({ accessToken: "fixture-only" });
  await assert.rejects(api.authenticatedAsset("https://other.test/uploads/path.png"), { kind: "configuration" });
  assert.deepEqual(seen, []);
  await assert.rejects(api.authenticatedAsset("/uploads/protected.png"), { kind: "invalid_data" });
  mime = "image/png";
  assert.equal((await api.authenticatedAsset("/uploads/protected.png")).type, mime);
  assert.deepEqual(seen, ["/uploads/protected.png", "/uploads/protected.png"]);
});
