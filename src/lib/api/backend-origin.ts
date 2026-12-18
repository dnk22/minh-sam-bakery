import { BackendRequestError } from "./errors.ts";

const DEFAULT_BACKEND_ORIGIN = "https://minhsambakery.vn";

export function resolveBackendOrigin(configuredOrigin?: string) {
  const value = configuredOrigin?.trim() || DEFAULT_BACKEND_ORIGIN;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new BackendRequestError("configuration");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    // Do not put a bad configuration value (which may contain a secret) in errors.
    throw new BackendRequestError("configuration");
  }
  return url.origin;
}

export function publicBackendOrigin() {
  // Use a direct access so Next can inline this *public* value in a future client build.
  return resolveBackendOrigin(process.env.NEXT_PUBLIC_BACKEND_BASE_URL);
}
