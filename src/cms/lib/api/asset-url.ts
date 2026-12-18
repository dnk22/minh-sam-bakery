import { browserApiBase } from "../../../lib/api/browser-client.ts";
import { buildBrowserAssetUrl } from "../../../lib/api/transport.ts";

/** Only the configured API origin and its canonical /uploads namespace get a bearer. */
export function protectedCmsAssetPath(
  value: string,
  documentOrigin = globalThis.location?.origin,
  apiOrigin = browserApiBase() || documentOrigin,
) {
  if (/[\\\u0000-\u0020\u007f]/.test(value)) return null;
  try {
    const parsed = new URL(value, documentOrigin ?? "https://asset.invalid");
    if (parsed.search || parsed.hash || parsed.username || parsed.password) return null;
    if (!value.startsWith("/uploads/") &&
        (!/^https?:\/\//i.test(value) || !apiOrigin || parsed.origin !== apiOrigin)) return null;
    const path = value.startsWith("/uploads/") ? value : parsed.pathname;
    if (/%2f|%5c|%2e/i.test(value)) return null;
    buildBrowserAssetUrl("", path);
    return path;
  } catch { return null; }
}

/** Normal images receive no bearer. Never accidentally publish a protected local URL. */
export function cmsAssetUrl(value: string) {
  if (protectedCmsAssetPath(value) || /[\\\u0000-\u0020\u007f]/.test(value)) return null;
  try {
    const url = new URL(value, globalThis.location?.origin ?? "https://asset.invalid");
    if (url.pathname.startsWith("/uploads/") &&
        (url.origin === (globalThis.location?.origin ?? "https://asset.invalid") || url.origin === browserApiBase())) return null;
  } catch { return null; }
  if (/^(?:https?:|blob:|data:)/i.test(value)) return value;
  return value.startsWith("/") && !value.startsWith("//") ? value : null;
}
