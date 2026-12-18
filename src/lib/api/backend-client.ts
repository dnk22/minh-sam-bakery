import "server-only";

import { publicBackendOrigin, resolveBackendOrigin } from "./backend-origin";
import { BackendRequestError } from "./errors";
import { requestApiEnvelope, type BackendRequestOptions } from "./transport";

export function backendBaseUrl() {
  const override = process.env.BACKEND_BASE_URL;
  return override?.trim() ? resolveBackendOrigin(override) : publicBackendOrigin();
}

export async function backendRequest<T>(
  options: Omit<BackendRequestOptions<T>, "baseUrl" | "fetchImpl"> & { requireHttps?: boolean },
) {
  const baseUrl = backendBaseUrl();
  const { requireHttps, ...requestOptions } = options;
  if (requireHttps && process.env.NODE_ENV === "production" && !baseUrl.startsWith("https://")) {
    throw new BackendRequestError("configuration");
  }
  return requestApiEnvelope({ ...requestOptions, baseUrl });
}
