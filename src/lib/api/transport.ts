import { BackendRequestError } from "./errors.ts";
import type { ApiResponse } from "./types";

export type BackendQueryValue = string | number | boolean | null | undefined;

export type BackendRequestOptions<T> = {
  baseUrl: string;
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, BackendQueryValue | BackendQueryValue[]>;
  body?: unknown;
  accessToken?: string;
  headers?: HeadersInit;
  signal?: AbortSignal;
  timeoutMs?: number;
  cache?: RequestCache;
  browser?: { credentials: RequestCredentials };
  next?: NextFetchRequestConfig;
  validate: (value: unknown) => value is T;
  fetchImpl?: typeof fetch;
};

export async function fetchApiResponse(options: Omit<BackendRequestOptions<unknown>, "validate">, asset = false): Promise<Response> {
  const url = asset ? buildBrowserAssetUrl(options.baseUrl, options.path) : options.browser
    ? buildBrowserApiUrl(options.baseUrl, options.path, options.query)
    : buildBackendUrl(options.baseUrl, options.path, options.query);
  const timeoutSignal = AbortSignal.timeout(options.timeoutMs ?? 12_000);
  const signal = options.signal
    ? AbortSignal.any([options.signal, timeoutSignal])
    : timeoutSignal;

  let response: Response;
  try {
    const isMultipart = typeof FormData !== "undefined" && options.body instanceof FormData;
    const requestBody = options.body === undefined ? undefined : isMultipart ? options.body as FormData : JSON.stringify(options.body);
    const headers = new Headers(options.headers);
    if (!headers.has("Accept")) headers.set("Accept", "application/json");
    if (options.body !== undefined && !isMultipart) headers.set("Content-Type", "application/json");
    if (options.browser) headers.delete("Authorization");
    if (options.accessToken) headers.set("Authorization", `Bearer ${options.accessToken}`);
    response = await (options.fetchImpl ?? fetch)(url, {
      method: options.method ?? "GET",
      body: requestBody,
      cache: options.cache,
      ...(options.browser ? { credentials: options.browser.credentials, redirect: "error" as const } : {}),
      next: options.next,
      signal,
      headers,
    });
  } catch {
    if (options.signal?.aborted) throw new BackendRequestError("aborted");
    if (timeoutSignal.aborted) throw new BackendRequestError("timeout");
    throw new BackendRequestError("network");
  }

  return response;
}

export async function requestApiEnvelope<T>(options: BackendRequestOptions<T>): Promise<ApiResponse<T>> {
  const response = await fetchApiResponse(options);
  let payload: unknown;
  try {
    payload = JSON.parse(await response.text());
  } catch {
    throw new BackendRequestError("invalid_json", { status: response.status });
  }
  if (!isApiEnvelope(payload)) {
    throw new BackendRequestError("invalid_envelope", { status: response.status });
  }
  if (!response.ok) {
    throw new BackendRequestError("http", {
      status: response.status,
      code: payload.code,
      backendMessage: payload.message,
      data: payload.data,
      retryAfter: response.headers.get("Retry-After") ?? undefined,
    });
  }
  if (payload.code < 200 || payload.code >= 300) {
    throw new BackendRequestError("application", {
      status: response.status,
      code: payload.code,
      backendMessage: payload.message,
      data: payload.data,
      retryAfter: response.headers.get("Retry-After") ?? undefined,
    });
  }
  if (!options.validate(payload.data)) {
    throw new BackendRequestError("invalid_data", { status: response.status, code: payload.code });
  }
  return payload as ApiResponse<T>;
}

export function buildBackendUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, BackendQueryValue | BackendQueryValue[]>,
) {
  const normalizedBase = `${baseUrl.replace(/\/$/, "")}/`;
  const url = new URL(path.replace(/^\//, ""), normalizedBase);
  Object.entries(query ?? {}).forEach(([key, rawValue]) => {
    const values = Array.isArray(rawValue) ? rawValue : [rawValue];
    values.forEach((value) => {
      if (value !== null && value !== undefined) url.searchParams.append(key, String(value));
    });
  });
  return url;
}

// Browser callers are constrained to the public API namespace even when attaching credentials.
export function buildBrowserApiUrl(
  baseUrl: string,
  path: string,
  query?: BackendRequestOptions<unknown>["query"],
): URL | string {
  if (!path.startsWith("/api/v1/") ||
      path.split("/").some((part) => part === "." || part === "..") ||
      /[\\?#\u0000-\u0020]|%2f|%5c|%2e/i.test(path)) {
    throw new BackendRequestError("configuration");
  }
  const sameOrigin = baseUrl === "";
  const base = sameOrigin ? "https://same-origin.invalid" : baseUrl;
  const url = buildBackendUrl(base, path, query);
  if (url.origin !== new URL(base).origin || !url.pathname.startsWith("/api/v1/")) {
    throw new BackendRequestError("configuration");
  }
  return sameOrigin ? url.pathname + url.search : url;
}

export function isApiEnvelope(value: unknown): value is ApiResponse<unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    typeof (value as Record<string, unknown>).code === "number" &&
    typeof (value as Record<string, unknown>).message === "string" &&
    "data" in value;
}

/** Browser bearer is sent only to the verified API origin and this asset namespace. */
export function buildBrowserAssetUrl(baseUrl: string, path: string) {
  if (!path.startsWith("/uploads/") || path.length > 1024 || /[\\?#\u0000-\u0020]|%2f|%5c|%2e/i.test(path) ||
      path.split("/").some(part => part === "." || part === "..")) {
    throw new BackendRequestError("configuration");
  }
  const base = new URL(baseUrl || "https://same-origin.invalid");
  const url = new URL(path, base);
  if (url.origin !== base.origin || !url.pathname.startsWith("/uploads/")) throw new BackendRequestError("configuration");
  return baseUrl ? url : url.pathname;
}
