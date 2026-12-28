/** Fixture builds cannot send authentication or checkout mutations to a public host. */
export function permitsStaticSession(mode: string | undefined, url: Pick<Location, "hostname" | "protocol" | "origin"> | undefined = globalThis.location, override = process.env.NEXT_PUBLIC_BACKEND_BASE_URL,
  approvedOrigin = process.env.NEXT_PUBLIC_STATIC_APPROVED_ORIGIN,
) {
  if (!url) return false;
  if (mode === "fixture") return !override?.trim() && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (mode !== "verified-backend" || url.protocol !== "https:" || approvedOrigin !== url.origin) return false;
  if (override?.trim()) {
    try { return new URL(override).origin === url.origin; } catch { return false; }
  }
  return true;
}

/** No cookie-mode fallback and no Backend override for the SPA auth entry point. */
export function permitsSpaCmsSession(
  mode: string | undefined,
  url: Pick<Location, "hostname" | "protocol" | "origin"> | undefined = globalThis.location,
  override = process.env.NEXT_PUBLIC_BACKEND_BASE_URL,
  approvedOrigin = process.env.NEXT_PUBLIC_STATIC_APPROVED_ORIGIN,
) {
  if (override?.trim()) return false;
  if (mode === "spa-dev") {
    return process.env.NODE_ENV === "development" && permitsStaticSession("fixture", url, "", approvedOrigin);
  }
  if (mode === "spa-fixture") return permitsStaticSession("fixture", url, "", approvedOrigin);
  return mode === "spa-bearer" && permitsStaticSession("verified-backend", url, "", approvedOrigin);
}
