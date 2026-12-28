import assert from "node:assert/strict";
import test from "node:test";
import { createStaticSession } from "../src/cms/features/auth/session/static-session.ts";
import { createTabRefreshStore } from "../src/cms/features/auth/session/tab-refresh-store.ts";
import { permitsSpaCmsSession, permitsStaticSession } from "../src/lib/api/static-deployment.ts";
import { sanitizeCmsRedirect } from "../src/cms/features/auth/lib/redirect.ts";

const user = { id: "s", email: "tester@example.test", fullName: "Tester", status: "ACTIVE",
  role: { id: "r", code: "ADMIN", name: "Admin" }, permissions: ["products.read"] };
const envelope = (data: unknown, status = 200) => Response.json({ code: status, message: "Fixture", data }, { status });
const credentials = { email: "tester@example.test", password: "fixture-only" };
const read = { path: "/api/v1/products", validate: (value: unknown): value is string => typeof value === "string" };
const pair = (number = 1) => ({ accessToken: `fake-access-${number}`, refreshToken: `fake-refresh-${number}`, expiresIn: "15m" });

function harness(fetchImpl: typeof fetch, allow = true, initialScope: string | null = null, map = new Map<string, string>()) {
  let scope = initialScope;
  let counter = 0;
  let denied = false;
  const storage = { getItem: (key: string) => map.get(key) ?? null, removeItem: (key: string) => { map.delete(key); },
    setItem: (key: string, value: string) => { map.set(key, value); }, get length() { return map.size; },
    clear() { map.clear(); }, key(index: number) { return [...map.keys()][index] ?? null; } };
  const store = createTabRefreshStore(() => scope, () => { if (denied) throw new Error("storage unavailable"); return storage; });
  const api = createStaticSession({
    baseUrl: "", fetchImpl, lock: task => task(), credentials: store, scope: () => scope,
    signedOut: () => scope?.startsWith("out:") === true,
    sessionSignal: signedOut => scope = `${signedOut ? "out" : "in"}:${++counter}`,
    supportsSpaSession: () => allow,
  });
  return { ...api, store, map, scope: () => scope, setScope: (value: string) => { scope = value; }, deny: () => { denied = true; } };
}

test("SPA bearer and checkout gates remain independent and origin-bound", () => {
  const local = { hostname: "127.0.0.1", protocol: "http:", origin: "http://127.0.0.1:4173" };
  const live = { hostname: "shop.example", protocol: "https:", origin: "https://shop.example" };
  assert.equal(permitsSpaCmsSession("spa-fixture", local, ""), true);
  assert.equal(permitsSpaCmsSession("spa-fixture", live, ""), false);
  assert.equal(permitsSpaCmsSession("spa-dev", local, ""), process.env.NODE_ENV === "development");
  assert.equal(permitsSpaCmsSession("spa-dev", live, ""), false);
  assert.equal(permitsSpaCmsSession("spa-dev", local, live.origin), false);
  assert.equal(permitsSpaCmsSession("fixture", local, ""), false);
  assert.equal(permitsSpaCmsSession("verified-backend", live, "", live.origin), false);
  assert.equal(permitsSpaCmsSession("spa-bearer", live, live.origin, live.origin), false);
  assert.equal(permitsSpaCmsSession("spa-bearer", live, "", "https://other.example"), false);
  assert.equal(permitsSpaCmsSession("spa-bearer", live, "", live.origin), true);
  assert.equal(permitsStaticSession("fixture", local, ""), true);
  assert.equal(permitsStaticSession("spa-bearer", live, "", live.origin), false);
  assert.equal(sanitizeCmsRedirect("/cms/login/?redirect=%2Fcms%2Fusers"), "/cms");
  assert.equal(sanitizeCmsRedirect("/cms/posts/chi-tiet/?id=Vi%E1%BB%87t&return=a%26b"), "/cms/posts/chi-tiet/?id=Vi%E1%BB%87t&return=a%26b");
  assert.equal(sanitizeCmsRedirect("/cms/%2e%2e/%2f%2fevil.example"), "/cms");
});

test("SPA auth obeys the Swagger credential/body and cache contract, with no cookies", async () => {
  const api = harness(async (input, init) => {
    assert.equal(init?.cache, "no-store");
    assert.equal(init?.credentials, "omit");
    const bearer = new Headers(init?.headers).get("authorization");
    if (input === "/api/v1/auth/login") {
      assert.equal(bearer, null);
      assert.deepEqual(JSON.parse(String(init?.body)), credentials);
      return envelope({ ...pair(), user });
    }
    assert.equal(input, "/api/v1/auth/logout");
    assert.equal(bearer, "Bearer " + pair().accessToken);
    assert.deepEqual(JSON.parse(String(init?.body)), { refreshToken: pair().refreshToken });
    return envelope({ revoked: true });
  });
  await api.login(credentials);
  assert.equal(api.store.read(), pair().refreshToken);
  assert.doesNotMatch(JSON.stringify(api.snapshot()) + JSON.stringify([...api.map]), /fake-access/);
  assert.doesNotMatch(JSON.stringify(api.snapshot()), /fake-refresh/);
  assert.deepEqual(await api.logout(), { revoked: true, localSessionCleared: true });
  assert.equal(api.map.size, 0);
  assert.equal(api.snapshot().status, "anonymous");
});

test("disabled mode, missing pair, malformed storage and denied persistence stay closed", async () => {
  let calls = 0;
  const disabled = harness(async () => { calls++; return envelope(null); }, false);
  await disabled.start();
  await assert.rejects(disabled.login(credentials));
  assert.equal(calls, 0);
  const missing = harness(async () => envelope({ accessToken: "mail", expiresIn: "15m", user }));
  await assert.rejects(missing.login(credentials), { kind: "invalid_data" });
  const denied = harness(async () => { calls++; return envelope({ ...pair(), user }); });
  denied.deny();
  await assert.rejects(denied.login(credentials), { kind: "configuration" });
  assert.equal(denied.snapshot().status, "unavailable");
  const corrupt = harness(async () => { calls++; return envelope(null); }, true, "in:seed");
  corrupt.map.set("minhsam-cms-spa-refresh-v1", "{not json}");
  await corrupt.start();
  assert.equal(calls, 0);
  assert.equal(corrupt.snapshot().status, "anonymous");
});

test("reload rotates and installs the bearer, with single-flight recovery for concurrent 401s", async () => {
  const scope = "in:reload";
  let rotations = 0;
  const api = harness(async (input, init) => {
    if (input === "/api/v1/auth/refresh") {
      assert.equal(api.store.read(), null, "remove the possibly spent token before sending");
      assert.equal(init?.credentials, "omit");
      assert.deepEqual(JSON.parse(String(init?.body)), { refreshToken: pair(++rotations).refreshToken });
      return envelope(pair(rotations + 1));
    }
    if (input === "/api/v1/auth/me") return envelope(user);
    return new Headers(init?.headers).get("authorization") === "Bearer " + pair(2).accessToken ? envelope(null, 401) : envelope("ok");
  }, true, scope);
  api.store.replace(pair().refreshToken, scope);
  const observers: Promise<unknown>[] = [];
  const cancel = api.subscribe(() => {
    if (api.snapshot().status === "authenticated" && !observers.length) observers.push(api.authenticated(read));
  });
  await api.start();
  await Promise.all([observers[0], api.authenticated(read), api.authenticated(read)]);
  assert.equal(rotations, 2);
  assert.equal(api.store.read(), pair(3).refreshToken);
  cancel();
});

test("lost refresh never replays spent token; /me outage retains verified rotated response only", async () => {
  const scope = "in:rotation";
  let requests = 0;
  const lost = harness(async () => { requests++; throw new Error("response lost"); }, true, scope);
  lost.store.replace(pair().refreshToken, scope);
  await lost.start();
  assert.equal(lost.snapshot().status, "unavailable");
  assert.equal(lost.store.read(), null);
  await lost.start();
  assert.equal(requests, 1);

  const outage = harness(async (input, init) => {
    if (input === "/api/v1/auth/refresh") {
      assert.equal(JSON.parse(String(init?.body)).refreshToken, pair(requests++).refreshToken);
      return envelope(pair(requests));
    }
    return requests === 2 ? envelope(null, 503) : envelope(user);
  }, true, scope);
  outage.store.replace(pair().refreshToken, scope);
  await outage.start();
  assert.equal(outage.snapshot().status, "unavailable");
  assert.equal(outage.store.read(), pair(2).refreshToken);
  const reloaded = harness(async (input, init) => {
    if (input === "/api/v1/auth/refresh") {
      assert.equal(JSON.parse(String(init?.body)).refreshToken, pair(2).refreshToken);
      return envelope(pair(3));
    }
    return envelope(user);
  }, true, scope, outage.map);
  await reloaded.start();
  assert.equal(reloaded.snapshot().status, "authenticated");
});

test("logout of an expired bearer sends at most one revocation and never retries a mutation", async () => {
  let writes = 0;
  let refreshes = 0;
  let logoutCalls = 0;
  const api = harness(async (input, init) => {
    if (input === "/api/v1/auth/login") return envelope({ user, ...pair() });
    if (input === "/api/v1/auth/refresh") { refreshes++; return envelope(pair(2)); }
    if (input === "/api/v1/auth/me") return envelope(user);
    if (input === "/api/v1/auth/logout") { logoutCalls++; return envelope(null, 401); }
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
  assert.equal(logoutCalls, 1);
  assert.equal(refreshes, 1);
  assert.equal(api.store.read(), null);
});

test("late refresh after logout or another tab signing in cannot write a replacement", async () => {
  for (const action of ["logout", "switch"]) {
    let allowResponse!: () => void;
    const wait = new Promise<void>(done => { allowResponse = done; });
    let started!: () => void;
    const requested = new Promise<void>(done => { started = done; });
    const scope = "in:pending";
    const api = harness(async () => { started(); await wait; return envelope(pair(2)); }, true, scope);
    api.store.replace(pair().refreshToken, scope);
    const work = api.start();
    await requested;
    if (action === "logout") await api.logout();
    else { api.setScope("in:other-tab"); api.sync(); }
    allowResponse();
    await work;
    assert.equal(api.snapshot().status, "anonymous");
    assert.equal(api.store.read(), null);
    await assert.rejects(api.authenticated(read), { status: 401 });
  }
});

test("same-user authorization changes fence old responses; different identity fails closed", async () => {
  let identity = user;
  let completeOldRead!: () => void;
  const pending = new Promise<void>(done => { completeOldRead = done; });
  let identities = 0;
  const api = harness(async input => {
    if (input === "/api/v1/auth/login") return envelope({ user, ...pair() });
    if (input === "/api/v1/auth/me") { identities++; return envelope(identity); }
    if (identity.role.id === "r") { await pending; return envelope("old privileged response"); }
    return envelope(null, 403);
  });
  await api.login(credentials);
  const oldRead = api.authenticated(read);
  identity = { ...user, role: { id: "reader", code: "READER", name: "Reader" }, permissions: [] };
  const result = await Promise.all([api.me(), api.me()]);
  assert.equal(identities, 1);
  assert.deepEqual(result[0].permissions, []);
  completeOldRead();
  await assert.rejects(oldRead, { kind: "aborted" });
  await assert.rejects(api.authenticated(read), { status: 403 });
  await api.me(); // The authorization check after 403 is single-flight.
  identity = { ...user, id: "other" };
  await assert.rejects(api.me(), { kind: "aborted" });
  assert.equal(api.snapshot().status, "expired");
  assert.equal(api.store.read(), null);
});
