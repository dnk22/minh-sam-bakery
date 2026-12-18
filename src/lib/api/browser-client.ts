import { resolveBackendOrigin } from "./backend-origin.ts";
import { backendErrorStatus, BackendRequestError } from "./errors.ts";
import { fetchApiResponse, requestApiEnvelope, type BackendRequestOptions } from "./transport.ts";

export type BrowserApiRequest<T> = Omit<BackendRequestOptions<T>, "baseUrl" | "browser" | "next" | "fetchImpl" | "accessToken">;
type AccessSession = { accessToken: string };
type SessionRecovery = () => Promise<AccessSession | null>;

/** Empty (default) means the current document origin, not an absolute API URL. */
export function browserApiBase(override = process.env.NEXT_PUBLIC_BACKEND_BASE_URL): string {
  return override?.trim() ? resolveBackendOrigin(override) : "";
}

/**
 * Infrastructure only: the supplied recovery function must use a verified
 * Backend-managed cookie contract. Neither this transport nor consumers
 * receive or persist a refresh token.
 */
export function createBrowserApi(options: {
  recoverSession: SessionRecovery;
  onSessionRecovered?: () => void;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}) {
  const baseUrl = options.baseUrl === undefined ? browserApiBase() : browserApiBase(options.baseUrl);
  let session: AccessSession | null = null;
  let epoch = 0;
  let readScope = new AbortController();
  let recovery: Promise<AccessSession | null> | undefined;

  function setSession(value: AccessSession | null) {
    epoch++;
    readScope.abort();
    readScope = new AbortController();
    session = value;
    recovery = undefined;
  }

  function recover() {
    if (recovery) return recovery;
    const expected = epoch;
    const pending = Promise.resolve().then(options.recoverSession).then((result) => {
      if (epoch !== expected) return null;
      session = result;
      if (result) options.onSessionRecovered?.();
      return result;
    }).finally(() => {
      if (recovery === pending) recovery = undefined;
    });
    recovery = pending;
    return pending;
  }

  function send<T>(request: BrowserApiRequest<T>, credentials: RequestCredentials, accessToken?: string) {
    return requestApiEnvelope({
      ...request,
      baseUrl,
      fetchImpl: options.fetchImpl,
      accessToken,
      browser: { credentials },
    });
  }

  async function forSession<T>(operation: (token: string, signal?: AbortSignal) => Promise<T>, read: boolean, signal?: AbortSignal) {
    const expected = epoch;
    const current = session;
    const scopedSignal = read
      ? (signal ? AbortSignal.any([signal, readScope.signal]) : readScope.signal)
      : signal;
    // Do not issue a protected operation before the application restores a session.
    if (!current) throw new BackendRequestError("http", { status: 401 });
    async function sendForSession(accessToken: string) {
      const response = await operation(accessToken, scopedSignal);
      if (expected !== epoch) throw new BackendRequestError("aborted");
      return response;
    }
    try {
      return await sendForSession(current.accessToken);
    } catch (error) {
      if (expected !== epoch) throw new BackendRequestError("aborted");
      if (!(error instanceof BackendRequestError) || backendErrorStatus(error) !== 401 ||
          !read) throw error;
      if (signal?.aborted) throw new BackendRequestError("aborted");
      // Late 401s may belong to a token already refreshed by another request.
      const updated = session && session.accessToken !== current.accessToken ? session : await recover();
      if (epoch !== expected) throw new BackendRequestError("aborted");
      if (!updated) throw error;
      if (signal?.aborted) throw new BackendRequestError("aborted");
      return sendForSession(updated.accessToken);
    }
  }

  return {
    publicRequest: <T>(request: BrowserApiRequest<T>) => send(request, "omit"),
    sessionRequest: <T>(request: BrowserApiRequest<T>) => send({ ...request, cache: "no-store" }, "include"),
    identifySession: <T>(request: BrowserApiRequest<T>, accessToken: string) => send(request, "omit", accessToken),
    authenticated: <T>(request: BrowserApiRequest<T>) =>
      forSession((token, signal) => send({ ...request, signal }, "omit", token), (request.method ?? "GET") === "GET", request.signal),
    authenticatedAsset: (path: string, signal?: AbortSignal) =>
      forSession(async (accessToken, signal) => {
        const response = await fetchApiResponse({ path, baseUrl, accessToken, signal,
          cache: "no-store", timeoutMs: 30_000, fetchImpl: options.fetchImpl,
          browser: { credentials: "omit" }, headers: { Accept: "image/*" },
        }, true);
        if (!response.ok) throw new BackendRequestError("http", { status: response.status });
        const mime = (response.headers.get("Content-Type") ?? "").split(";")[0].toLowerCase();
        if (!["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"].includes(mime)) {
          throw new BackendRequestError("invalid_data");
        }
        return response.blob();
      }, true, signal),
    recover,
    setSession,
    clearSession: () => setSession(null),
    fenceAuthorization: () => setSession(session),
  };
}
