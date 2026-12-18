import { createBrowserApi, type BrowserApiRequest } from "../../../../lib/api/browser-client.ts";
import { backendErrorStatus, BackendRequestError } from "../../../../lib/api/errors.ts";
import type { LoginCredentials } from "../schemas/login.schema.ts";
import { isCmsAuthUser, isCmsAuthTokens, isCmsLoginResult, isLogoutResult } from "../lib/validation.ts";
import { toCmsAuthBackendError } from "../lib/auth-errors.ts";
import { isOpaqueRefreshToken, type createTabRefreshStore } from "./tab-refresh-store.ts";
import type { CmsAuthUser, CmsAuthTokens, CmsLoginResult } from "../types.ts";

export type StaticSession =
  | { status: "loading" | "anonymous" | "expired" | "locked" | "forbidden" | "unavailable" }
  | { status: "authenticated"; user: CmsAuthUser };

/** Identifies a private query scope; never use the bearer or profile PII as a key. */
export function authorizationScope(user: CmsAuthUser) {
  return JSON.stringify([user.id, user.role.id, user.role.code, [...new Set(user.permissions)].sort()]);
}

const loading: StaticSession = { status: "loading" };
type BrowserOptions = Parameters<typeof createBrowserApi>[0];
function isSpaTokens(value: unknown): value is CmsAuthTokens {
  return isCmsAuthTokens(value) && isOpaqueRefreshToken(value.refreshToken) &&
    /^[\x21-\x7e]+$/.test(value.accessToken) && value.accessToken.length <= 8192;
}

function isSpaLogin(value: unknown): value is CmsLoginResult {
  return isCmsLoginResult(value) && isSpaTokens(value);
}

/** Injectable so fixture validation never connects to a real Backend. */
export function createStaticSession(options: Pick<BrowserOptions, "fetchImpl" | "baseUrl"> & {
  supportsSpaSession: () => boolean;
  scope: () => string | null;
  credentials: ReturnType<typeof createTabRefreshStore>;
  lock: <T>(operation: () => Promise<T>) => Promise<T>;
  sessionSignal: (signedOut: boolean) => string;
  signedOut: () => boolean;
}) {
  let snapshot = loading;
  let revision = 0;
  let ownedScope: string | null = null;
  let recoveredUser: CmsAuthUser | undefined;
  let recoveryAllowed = true;
  let identityFlight: Promise<CmsAuthUser> | undefined;
  let logoutFlight: Promise<{ revoked: boolean; localSessionCleared: true }> | undefined;
  const listeners = new Set<() => void>();
  const publish = (value: StaticSession) => {
    snapshot = value;
    listeners.forEach(listener => listener());
  };
  function reset(value: StaticSession, clearCredential = true) {
    if (clearCredential) options.credentials.clear();
    revision++;
    recoveredUser = undefined;
    identityFlight = undefined;
    api.clearSession();
    publish(value);
  }

  function publishUser(user: CmsAuthUser) {
    if (snapshot.status === "authenticated" && authorizationScope(snapshot.user) !== authorizationScope(user)) {
      revision++;
      identityFlight = undefined;
      api.fenceAuthorization();
    }
    publish({ status: "authenticated", user });
  }

  const api = createBrowserApi({
    baseUrl: options.baseUrl,
    fetchImpl: options.fetchImpl,
    onSessionRecovered: () => {
      if (recoveredUser) publishUser(recoveredUser);
      recoveredUser = undefined;
    },
    async recoverSession(): Promise<{ accessToken: string } | null> {
      const expected = revision;
      const generation = options.scope();
      if (!recoveryAllowed || options.signedOut()) return null;
      if (!options.supportsSpaSession()) { publish({ status: "unavailable" }); return null; }
      const current = () => revision === expected && options.scope() === generation && !options.signedOut();
      return options.lock(async () => {
        if (!current()) return null;
        const refreshToken = options.credentials.take();
        if (!refreshToken || !generation) {
          reset({ status: snapshot.status === "authenticated" ? "expired" : "anonymous" });
          return null;
        }
        let rotated = false;
        try {
          const token = (await api.publicRequest({
            path: "/api/v1/auth/refresh", method: "POST", body: { refreshToken }, cache: "no-store", validate: isSpaTokens,
          })).data;
          if (!current()) return null;
          if (!options.credentials.replace(token.refreshToken, generation)) {
            reset({ status: "unavailable" });
            return null;
          }
          rotated = true;
          const user = (await api.identifySession({
            path: "/api/v1/auth/me", validate: isCmsAuthUser,
          }, token.accessToken)).data;
          if (!current()) return null;
          if (user.status !== "ACTIVE") { reset({ status: "locked" }); return null; }
          if (snapshot.status === "authenticated" && snapshot.user.id !== user.id) {
            reset({ status: "expired" });
            return null;
          }
          ownedScope = generation;
          recoveredUser = user;
          return { accessToken: token.accessToken };
        } catch (error) {
          if (!current()) return null;
          const failure = toCmsAuthBackendError(error, rotated ? "me" : "refresh");
          const status = failure.kind === "unauthorized" ? "expired"
            : failure.kind === "locked" ? "locked"
            : failure.kind === "forbidden" ? "forbidden" : "unavailable";
          // If /me failed transiently, only the already-rotated credential
          // can be retried. Never retry the spent credential after a lost reply.
          reset({ status }, !(rotated && status === "unavailable"));
          return null;
        }
      });
    },
  });

  async function login(credentials: LoginCredentials, signal?: AbortSignal) {
    if (!options.supportsSpaSession()) throw new BackendRequestError("configuration");
    if (logoutFlight) await logoutFlight;
    if (!options.credentials.clear()) {
      reset({ status: "unavailable" });
      throw new BackendRequestError("configuration");
    }
    reset(loading, false);
    const expected = revision;
    const previousScope = options.scope();
    const current = () => expected === revision && previousScope === options.scope();
    return options.lock(async () => {
      if (!current()) throw new BackendRequestError("aborted");
      try {
        const result = (await api.publicRequest({
          path: "/api/v1/auth/login", method: "POST", body: credentials, signal, cache: "no-store", validate: isSpaLogin,
        })).data;
        if (!current()) throw new BackendRequestError("aborted");
        if (result.user.status !== "ACTIVE") {
          reset({ status: "locked" });
          throw new BackendRequestError("http", { status: 423 });
        }
        const nextScope = options.sessionSignal(false);
        if (!options.credentials.replace(result.refreshToken, nextScope)) {
          reset({ status: "unavailable" });
          throw new BackendRequestError("configuration");
        }
        ownedScope = nextScope;
        recoveryAllowed = true;
        api.setSession({ accessToken: result.accessToken });
        publish({ status: "authenticated", user: result.user });
        return result.user;
      } catch (error) {
        if (current()) reset({ status: "anonymous" });
        throw error;
      }
    });
  }

  function logout(signal?: AbortSignal) {
    if (logoutFlight) return logoutFlight;
    const accessToken = api.accessToken();
    const refreshToken = options.credentials.take();
    recoveryAllowed = false;
    const signOutScope = options.sessionSignal(true);
    reset({ status: "anonymous" });
    logoutFlight = options.lock(async () => {
      let revoked = false;
      try {
        if (accessToken && refreshToken && options.supportsSpaSession() && options.scope() === signOutScope) {
          const response = await api.identifySession({
            path: "/api/v1/auth/logout", method: "POST", body: { refreshToken }, signal, validate: isLogoutResult,
          }, accessToken);
          revoked = response.data.revoked;
        }
      } catch { /* An expired bearer or lost response cannot confirm revocation. Do not retry. */ }
      return { revoked, localSessionCleared: true as const };
    }).finally(() => { logoutFlight = undefined; });
    return logoutFlight;
  }

  async function start() {
    if (!recoveryAllowed || options.signedOut()) { reset({ status: "anonymous" }); return; }
    if (snapshot.status === "authenticated") return;
    if (!options.supportsSpaSession()) { publish({ status: "unavailable" }); return; }
    if (!options.credentials.read()) { reset({ status: "anonymous" }); return; }
    publish(loading);
    await api.recover();
  }

  function me() {
    if (identityFlight) return identityFlight;
    if (snapshot.status === "authenticated" && !isCurrentSession()) return Promise.reject(new BackendRequestError("aborted"));
    const expected = revision;
    const pending = api.authenticated({ path: "/api/v1/auth/me", cache: "no-store", validate: isCmsAuthUser })
      .then(({ data: user }) => {
        if (expected !== revision || snapshot.status !== "authenticated" || !isCurrentSession())
          throw new BackendRequestError("aborted");
        if (user.id !== snapshot.user.id) {
          reset({ status: "expired" });
          throw new BackendRequestError("aborted");
        }
        if (user.status !== "ACTIVE") reset({ status: "locked" });
        else publishUser(user);
        return user;
      }).catch(error => {
        if (error instanceof BackendRequestError && expected === revision && snapshot.status === "authenticated") {
          if (backendErrorStatus(error) === 403) reset({ status: "forbidden" });
          if (backendErrorStatus(error) === 423) reset({ status: "locked" });
          if (backendErrorStatus(error) === 401) reset({ status: "expired" });
        }
        throw error;
      }).finally(() => { if (identityFlight === pending) identityFlight = undefined; });
    identityFlight = pending;
    return pending;
  }

  function isCurrentSession() {
    if (ownedScope && ownedScope === options.scope() && !options.signedOut()) return true;
    reset({ status: "anonymous" });
    return false;
  }

  function sync() {
    // Other tabs receive a generation change, never credentials. A new sign-in
    // invalidates old local state without attempting remote logout of another tab.
    ownedScope = null;
    recoveryAllowed = !options.signedOut();
    reset({ status: "anonymous" });
  }

  return {
    me,
    login,
    async authenticatedAsset(path: string, signal?: AbortSignal) {
      if (snapshot.status === "authenticated" && !isCurrentSession()) throw new BackendRequestError("aborted");
      const blob = await api.authenticatedAsset(path, signal);
      if (!isCurrentSession()) throw new BackendRequestError("aborted");
      return blob;
    },
    logout,
    start,
    snapshot: () => snapshot,
    serverSnapshot: () => loading,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    sync,
    async authenticated<T>(request: BrowserApiRequest<T>) {
      if (snapshot.status === "authenticated" && !isCurrentSession()) throw new BackendRequestError("aborted");
      const expected = revision;
      try {
        const result = await api.authenticated(request);
        if (!isCurrentSession()) throw new BackendRequestError("aborted");
        return result;
      }
      catch (error) {
        if (expected === revision && snapshot.status === "authenticated" && error instanceof BackendRequestError) {
          if (backendErrorStatus(error) === 423) reset({ status: "locked" });
          if (backendErrorStatus(error) === 403) void me().catch(() => undefined);
          if (backendErrorStatus(error) === 401) {
            if ((request.method ?? "GET") === "GET") reset({ status: "expired" });
            else await api.recover(); // Preserve the original outcome; never replay a write.
          }
        }
        throw error;
      }
    },
  };
}
