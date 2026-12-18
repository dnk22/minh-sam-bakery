import { createStaticSession } from "../../features/auth/session/static-session.ts";
import { withSessionLock } from "../../features/auth/session/refresh-coordinator.ts";
import { backendErrorStatus, BackendRequestError } from "../../../lib/api/errors.ts";
import type { BrowserApiRequest } from "../../../lib/api/browser-client.ts";
import { permitsStaticSession } from "../../../lib/api/static-deployment.ts";
import { CmsApiError } from "./errors.ts";

export const STATIC_SESSION_SIGNAL = "minhsam-cms-static-session-v1";
const logoutNoticeKey = STATIC_SESSION_SIGNAL + "-logout";
let localSignOut = false;

export function currentSignOutSignal() {
  const signal = storageValue();
  return signal?.startsWith("out:") ? signal : null;
}

export function recordLogoutOutcome(signal: string | null, revoked: boolean) {
  if (!signal || currentSignOutSignal() !== signal) return;
  try {
    sessionStorage.setItem(logoutNoticeKey, signal + (revoked ? ":revoked" : ":unverified"));
  } catch { /* An unavailable browser store must not imply revocation. */ }
}

export function logoutOutcome(): "revoked" | "unverified" | null {
  const signal = currentSignOutSignal();
  if (!signal) return null;
  try {
    if (sessionStorage.getItem(logoutNoticeKey) === signal + ":revoked") return "revoked";
  } catch { /* With only a sign-out fence, revocation is not confirmed. */ }
  return "unverified";
}

function storageValue() {
  try { return globalThis.localStorage?.getItem(STATIC_SESSION_SIGNAL); } catch { return null; }
}

export const staticSession = createStaticSession({
  supportsCookieSession: () => permitsStaticSession(process.env.NEXT_PUBLIC_CMS_COOKIE_SESSION),
  lock: withSessionLock,
  signedOut: () => localSignOut || storageValue()?.startsWith("out:") === true,
  sessionSignal(signedOut) {
    localSignOut = signedOut;
    try { globalThis.localStorage.setItem(STATIC_SESSION_SIGNAL, (signedOut ? "out:" : "in:") + crypto.randomUUID()); }
    catch { /* The sign-out fence still holds in this document. */ }
  },
});

export function syncStaticSession(event: StorageEvent) {
  if (event.key !== STATIC_SESSION_SIGNAL || event.newValue !== storageValue()) return;
  localSignOut = event.newValue?.startsWith("out:") ?? true;
  staticSession.sync(localSignOut, () => storageValue() === event.newValue);
}

export function normalizeCmsError(error: unknown): CmsApiError {
  if (error instanceof CmsApiError) return error;
  if (!(error instanceof BackendRequestError)) return new CmsApiError("UNAVAILABLE", "Không thể hoàn tất yêu cầu.");
  const status = backendErrorStatus(error);
  const messages: Record<number, [string, string]> = {
    400: ["VALIDATION", "Dữ liệu không hợp lệ."],
    401: ["UNAUTHORIZED", "Phiên đăng nhập hoặc thông tin đăng nhập không hợp lệ."],
    403: ["FORBIDDEN", "Tài khoản không có quyền thực hiện thao tác này."],
    404: ["NOT_FOUND", "Không tìm thấy dữ liệu."],
    409: ["CONFLICT", "Thao tác xung đột với dữ liệu hiện tại."],
    422: ["VALIDATION", "Dữ liệu không hợp lệ."],
    423: ["LOCKED", "Tài khoản đã bị khóa."],
    429: ["RATE_LIMITED", "Có quá nhiều yêu cầu. Vui lòng thử lại sau."],
  };
  const fallback = error.kind === "timeout"
    ? ["TIMEOUT", "Hệ thống phản hồi quá lâu."] : ["UNAVAILABLE", "Dịch vụ quản trị đang tạm gián đoạn."];
  const [code, message] = messages[status ?? 0] ?? fallback;
  const details = error.data;
  const errors = details && typeof details === "object" && "errors" in details && Array.isArray(details.errors) ? details.errors : [];
  const fields = Object.fromEntries(errors.flatMap((entry: unknown) => {
    if (!entry || typeof entry !== "object" || !("field" in entry) || !("message" in entry)
      || typeof entry.field !== "string" || typeof entry.message !== "string"
      || !/^[a-zA-Z][\w.[\]-]{0,127}$/.test(entry.field)) return [];
    return [[entry.field, entry.message.slice(0, 300)]];
  }));
  return new CmsApiError(code, message, { status, fields });
}

export const cmsBrowserApi = {
  async authenticated<T>(request: BrowserApiRequest<T>) {
    try { return await staticSession.authenticated(request); } catch (error) { throw normalizeCmsError(error); }
  },
};
