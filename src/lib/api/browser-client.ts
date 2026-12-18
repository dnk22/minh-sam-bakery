import { resolveBackendOrigin } from "./backend-origin.ts";
import { BackendRequestError } from "./errors.ts";
import { requestApiEnvelope, type BackendRequestOptions } from "./transport.ts";

type Request<T> = Omit<BackendRequestOptions<T>, "baseUrl" | "browser" | "next" | "fetchImpl" | "accessToken">;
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
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}) {
  const baseUrl = options.baseUrl === undefined ? browserApiBase() : browserApiBase(options.baseUrl);
  let session: AccessSession | null = null;
  let epoch = 0;
  let recovery: Promise<AccessSession | null> | undefined;

  function setSession(value: AccessSession | null) {
    epoch++;
    session = value;
    recovery = undefined;
  }

  function recover() {
    if (recovery) return recovery;
    const expected = epoch;
    const pending = Promise.resolve().then(options.recoverSession).then((result) => {
      if (epoch !== expected) return null;
      session = result;
      return result;
    }).finally(() => {
      if (recovery === pending) recovery = undefined;
    });
    recovery = pending;
    return pending;
  }

  function send<T>(request: Request<T>, credentials: RequestCredentials, accessToken?: string) {
    return requestApiEnvelope({
      ...request,
      baseUrl,
      fetchImpl: options.fetchImpl,
      accessToken,
      browser: { credentials },
    });
  }

  async function authenticated<T>(request: Request<T>) {
    const expected = epoch;
    const current = session;
    // Do not issue a protected operation before the application restores a session.
    if (!current) throw new BackendRequestError("http", { status: 401 });
    async function sendForSession(accessToken: string) {
      const response = await send(request, "include", accessToken);
      if (expected !== epoch) throw new BackendRequestError("aborted");
      return response;
    }
    try {
      return await sendForSession(current.accessToken);
    } catch (error) {
      if (!(error instanceof BackendRequestError) || error.status !== 401 ||
          (request.method ?? "GET") !== "GET" || expected !== epoch) throw error;
      if (request.signal?.aborted) throw new BackendRequestError("aborted");
      // Late 401s may belong to a token already refreshed by another request.
      const updated = session && session.accessToken !== current.accessToken ? session : await recover();
      if (!updated || epoch !== expected) throw error;
      if (request.signal?.aborted) throw new BackendRequestError("aborted");
      return sendForSession(updated.accessToken);
    }
  }

  return {
    publicRequest: <T>(request: Request<T>) => send(request, "omit"),
    sessionRequest: <T>(request: Request<T>) => send({ ...request, cache: "no-store" }, "include"),
    authenticated,
    recover,
    setSession,
    clearSession: () => setSession(null),
  };
}
