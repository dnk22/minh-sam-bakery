import assert from "node:assert/strict";
import test from "node:test";
import { createStaticSession } from "../src/cms/features/auth/session/static-session.ts";
import { permitsStaticSession } from "../src/lib/api/static-deployment.ts";
import { sanitizeCmsRedirect } from "../src/cms/features/auth/lib/redirect.ts";

const user = { id: "s", email: "tester@example.test", fullName: "Tester", status: "ACTIVE",
  role: { id: "r", code: "ADMIN", name: "Admin" }, permissions: ["products.read"] };
const envelope = (data: unknown, status = 200) => Response.json({ code: status, message: "Fixture", data }, { status });
const credentials = { email: "tester@example.test", password: "fixture-only" };
const read = { path: "/api/v1/products", validate: (value: unknown): value is string => typeof value === "string" };
function harness(fetchImpl: typeof fetch, allow = true) {
  let out = false;
  return createStaticSession({ baseUrl: "", fetchImpl, lock: task => task(),
    signedOut: () => out, sessionSignal: signedOut => { out = signedOut; }, supportsCookieSession: () => allow });
}

test("static cookie mode refuses unknown, cross-origin and production fixture hosts", () => {
  const local = { hostname: "127.0.0.1", protocol: "http:", origin: "http://127.0.0.1:4173" };
  const live = { hostname: "shop.example", protocol: "https:", origin: "https://shop.example" };
  assert.equal(permitsStaticSession("fixture", local, ""), true);
  assert.equal(permitsStaticSession("fixture", local, "https://unexpected.example"), false);
  assert.equal(permitsStaticSession("fixture", live, ""), false);
  assert.equal(permitsStaticSession(undefined, live, ""), false);
  assert.equal(permitsStaticSession("verified-backend", live, "", ""), false);
  assert.equal(permitsStaticSession("verified-backend", live, "", "https://unexpected.example"), false);
  assert.equal(permitsStaticSession("verified-backend", live, "https://unexpected.example", live.origin), false);
  assert.equal(permitsStaticSession("verified-backend", live, "", live.origin), true);
  assert.equal(sanitizeCmsRedirect("/cms/login/?redirect=%2Fcms%2Fusers"), "/cms");
  assert.equal(sanitizeCmsRedirect("/cms/posts/chi-tiet/?id=Vi%E1%BB%87t&return=a%26b"), "/cms/posts/chi-tiet/?id=Vi%E1%BB%87t&return=a%26b");
  assert.equal(sanitizeCmsRedirect("/cms/%2e%2e/%2f%2fevil.example"), "/cms");
});

test("static CMS sends no credentials for disabled mode or untrusted legacy JSON session", async () => {
  let calls = 0;
  const disabled = harness(async () => { calls++; return envelope(null); }, false);
  await disabled.start();
  await assert.rejects(disabled.login(credentials));
  assert.equal(calls, 0);
  assert.equal(disabled.snapshot().status, "unavailable");
  const legacy = harness(async () => envelope({ accessToken: "fake", refreshToken: "forbidden", expiresIn: "15m", user }));
  await assert.rejects(legacy.login(credentials));
  assert.equal(legacy.snapshot().status, "anonymous");
});

test("bootstrap installs the bearer before publishing, then coalesces concurrent read refreshes", async () => {
  let refreshes = 0;
  const api = harness(async (input, init) => {
    if (input === "/api/v1/auth/refresh") {
      assert.equal(init?.credentials, "include");
      assert.deepEqual(JSON.parse(String(init?.body)), {});
      return envelope({ accessToken: `fixture-${++refreshes}`, expiresIn: "15m" });
    }
    if (input === "/api/v1/auth/me") return envelope(user);
    const authorization = new Headers(init?.headers).get("Authorization");
    assert.equal(init?.credentials, "omit");
    return authorization === "Bearer fixture-1" ? envelope(null, 401) : envelope("ok");
  });
  const whenPublished: Promise<unknown>[] = [];
  const unsubscribe = api.subscribe(() => {
    if (api.snapshot().status === "authenticated" && whenPublished.length === 0) whenPublished.push(api.authenticated(read));
  });
  await api.start();
  const data = await Promise.all([whenPublished[0], api.authenticated(read), api.authenticated(read)]);
  assert.equal(data.length, 3);
  assert.equal(refreshes, 2);
  unsubscribe();
});

test("unauthorized writes are never replayed; forbidden and ambiguous revocation stay distinct", async () => {
  let writes = 0;
  let refreshes = 0;
  const api = harness(async (input, init) => {
    if (input === "/api/v1/auth/login") return envelope({ user, accessToken: "initial", expiresIn: "15m" });
    if (input === "/api/v1/auth/refresh") { refreshes++; return envelope({ accessToken: "updated", expiresIn: "15m" }); }
    if (input === "/api/v1/auth/me") return envelope(user);
    if (input === "/api/v1/auth/logout") throw new Error("offline");
    if (init?.method === "POST") { writes++; return envelope(null, 401); }
    return envelope(null, 403);
  });
  await api.login(credentials);
  await assert.rejects(api.authenticated({ ...read, method: "POST" }), { status: 401 });
  await assert.rejects(api.authenticated(read), { status: 403 });
  assert.equal(api.snapshot().status, "authenticated");
  assert.equal(writes, 1);
  assert.equal(refreshes, 1);
  assert.deepEqual(await api.logout(), { revoked: false, localSessionCleared: true });
  await api.start();
  assert.equal(api.snapshot().status, "anonymous");
  assert.equal(refreshes, 1);
});

test("in-flight session recovery cannot resurrect a user after logout", async () => {
  let allowResponse!: () => void;
  const wait = new Promise<void>(r => { allowResponse = r; });
  let started!: () => void;
  const requested = new Promise<void>(r => { started = r; });
  const api = harness(async input => {
    if (input === "/api/v1/auth/logout") return envelope({ revoked: true });
    started();
    await wait;
    return envelope({ accessToken: "stale", expiresIn: "15m" });
  });
  const work = api.start();
  await requested;
  await api.logout();
  allowResponse();
  await work;
  assert.equal(api.snapshot().status, "anonymous");
  await assert.rejects(api.authenticated(read), { status: 401 });
});

test("same-user authorization changes fence old data and retain only the current principal", async () => {
  let role = user.role;
  let completeOldRead!: () => void;
  const pending = new Promise<void>(done => { completeOldRead = done; });
  let identities = 0;
  const api = harness(async input => {
    if (input === "/api/v1/auth/login") return envelope({ user, accessToken: "initial", expiresIn: "15m" });
    if (input === "/api/v1/auth/me") {
      identities++;
      return envelope({ ...user, role, permissions: role.id === "r" ? user.permissions : [] });
    }
    if (role.id === "r") { await pending; return envelope("old privileged response"); }
    return envelope(null, 403);
  });
  await api.login(credentials);
  const oldRead = api.authenticated(read);
  role = { id: "reader", code: "READER", name: "Reader" };
  const identity = await Promise.all([api.me(), api.me()]);
  assert.equal(identities, 1);
  assert.deepEqual(identity[0].permissions, []);
  completeOldRead();
  await assert.rejects(oldRead, { kind: "aborted" });
  await assert.rejects(api.authenticated(read), { status: 403 });
  assert.equal(api.snapshot().status, "authenticated");
});

test("an in-flight account change cannot reuse the old principal epoch", async () => {
  const api = harness(async input => {
    if (input === "/api/v1/auth/login") return envelope({ user, accessToken: "old", expiresIn: "15m" });
    if (input === "/api/v1/auth/me") return envelope({ ...user, id: "other" });
    return envelope("protected");
  });
  await api.login(credentials);
  await assert.rejects(api.me(), { kind: "aborted" });
  assert.equal(api.snapshot().status, "expired");
  await assert.rejects(api.authenticated(read), { status: 401 });
});
