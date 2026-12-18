import { createBrowserApi, type BrowserApiRequest } from "../../../../lib/api/browser-client.ts";
import { backendErrorStatus, BackendRequestError } from "../../../../lib/api/errors.ts";
import type { LoginCredentials } from "../schemas/login.schema.ts";
import { isCmsAuthUser, isLogoutResult, isRecord, parseDurationSeconds } from "../lib/validation.ts";
import { toCmsAuthBackendError } from "../lib/auth-errors.ts";
import type { CmsAuthUser } from "../types.ts";

export type StaticSession =
  | { status: "loading" | "anonymous" | "expired" | "locked" | "forbidden" | "unavailable" }
  | { status: "authenticated"; user: CmsAuthUser };

/** Identifies a private query scope; never use the bearer or profile PII as a key. */
export function authorizationScope(user: CmsAuthUser) {
  return JSON.stringify([user.id, user.role.id, user.role.code, [...new Set(user.permissions)].sort()]);
}

const loading: StaticSession = { status: "loading" };
type BrowserOptions = Parameters<typeof createBrowserApi>[0];
type Token = { accessToken: string; expiresIn: string };

function isAccessToken(value: unknown): value is Token {
  return isRecord(value) && !("refreshToken" in value) &&
    typeof value.accessToken === "string" && value.accessToken.length > 0 &&
    typeof value.expiresIn === "string" && parseDurationSeconds(value.expiresIn) !== null;
}

function isLogin(value: unknown): value is Token & { user: CmsAuthUser } {
  return isAccessToken(value) && "user" in value && isCmsAuthUser(value.user);
}

/** Injectable so fixture validation never connects to a real Backend. */
export function createStaticSession(options: Pick<BrowserOptions, "fetchImpl" | "baseUrl"> & {
  supportsCookieSession: () => boolean;
  lock: <T>(operation: () => Promise<T>) => Promise<T>;
  sessionSignal: (signedOut: boolean) => void;
  signedOut: () => boolean;
}) {
  let snapshot = loading;
  let revision = 0;
  let recoveredUser: CmsAuthUser | undefined;
  let recoveryAllowed = true;
  let identityFlight: Promise<CmsAuthUser> | undefined;
  let logoutFlight: Promise<{ revoked: boolean; localSessionCleared: true }> | undefined;
  const listeners = new Set<() => void>();
  const publish = (value: StaticSession) => {
    snapshot = value;
    listeners.forEach(listener => listener());
  };
  function reset(value: StaticSession) {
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
    ...options,
    onSessionRecovered: () => {
      if (recoveredUser) publishUser(recoveredUser);
      recoveredUser = undefined;
    },
    async recoverSession(): Promise<Token | null> {
      const generation = revision;
      if (!recoveryAllowed || options.signedOut()) return null;
      if (!options.supportsCookieSession()) {
        publish({ status: "unavailable" });
        return null;
      }
      return options.lock(async () => {
        if (revision !== generation || options.signedOut()) return null;
        try {
          const token = (await api.sessionRequest({
            path: "/api/v1/auth/refresh", method: "POST", body: {}, validate: isAccessToken,
          })).data;
          if (revision !== generation || options.signedOut()) return null;
          const user = (await api.identifySession({
            path: "/api/v1/auth/me", cache: "no-store", validate: isCmsAuthUser,
          }, token.accessToken)).data;
          if (revision !== generation || options.signedOut()) return null;
          if (user.status !== "ACTIVE") { reset({ status: "locked" }); return null; }
          if (snapshot.status === "authenticated" && snapshot.user.id !== user.id) {
            // Never apply one account's replay or query results to another account.
            reset({ status: "expired" });
            return null;
          }
          recoveredUser = user;
          return token;
        } catch (error) {
          if (revision !== generation || options.signedOut()) return null;
          const failure = toCmsAuthBackendError(error, "refresh");
          reset({ status: failure.kind === "unauthorized" ? "expired"
            : failure.kind === "locked" ? "locked"
            : failure.kind === "forbidden" ? "forbidden" : "unavailable" });
          return null;
        }
      });
    },
  });

  async function login(credentials: LoginCredentials, signal?: AbortSignal) {
    if (!options.supportsCookieSession()) throw new BackendRequestError("configuration");
    if (logoutFlight) await logoutFlight;
    reset(loading);
    const generation = revision;
    return options.lock(async () => {
      if (generation !== revision) throw new BackendRequestError("aborted");
      try {
        const result = (await api.sessionRequest({
          path: "/api/v1/auth/login", method: "POST", body: credentials, signal, validate: isLogin,
        })).data;
        if (generation !== revision) throw new BackendRequestError("aborted");
        if (result.user.status !== "ACTIVE") {
          reset({ status: "locked" });
          throw new BackendRequestError("http", { status: 423 });
        }
        options.sessionSignal(false);
        recoveryAllowed = true;
        api.setSession({ accessToken: result.accessToken });
        publish({ status: "authenticated", user: result.user });
        return result.user;
      } catch (error) {
        if (generation === revision) reset({ status: "anonymous" });
        throw error;
      }
    });
  }

  function logout(signal?: AbortSignal) {
    if (logoutFlight) return logoutFlight;
    recoveryAllowed = false;
    reset({ status: "anonymous" });
    options.sessionSignal(true);
    logoutFlight = options.lock(async () => {
      let revoked = false;
      try {
        if (options.supportsCookieSession()) {
          const response = await api.sessionRequest({
            path: "/api/v1/auth/logout", method: "POST", body: {}, signal, validate: isLogoutResult,
          });
          revoked = response.data.revoked;
        }
      } catch { /* An unreachable server cannot confirm revocation. Keep the local sign-out fence. */ }
      return { revoked, localSessionCleared: true as const };
    }).finally(() => { logoutFlight = undefined; });
    return logoutFlight;
  }

  async function start() {
    if (!recoveryAllowed || options.signedOut()) { reset({ status: "anonymous" }); return; }
    if (snapshot.status === "authenticated") return;
    publish(loading);
    await api.recover();
  }

  function me() {
    if (identityFlight) return identityFlight;
    const expected = revision;
    const pending = api.authenticated({ path: "/api/v1/auth/me", cache: "no-store", validate: isCmsAuthUser })
      .then(({ data: user }) => {
        if (expected !== revision || snapshot.status !== "authenticated")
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

  function sync(signedOut: boolean, stillCurrent: () => boolean = () => true) {
    if (!signedOut && logoutFlight) {
      void logoutFlight.then(() => { if (stillCurrent()) sync(false, stillCurrent); });
      return;
    }
    recoveryAllowed = !signedOut;
    reset({ status: signedOut ? "anonymous" : "loading" });
    if (!signedOut) void start();
  }

  return {
    me,
    login,
    authenticatedAsset: api.authenticatedAsset,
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
      const expected = revision;
      try { return await api.authenticated(request); }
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
