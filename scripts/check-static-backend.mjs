// Read-only deployment admission check: GET and OPTIONS only, no accounts or payloads.
import { publicBackendOrigin, resolveBackendOrigin } from "../src/lib/api/backend-origin.ts";

const [frontend, mode = "--cross-origin"] = process.argv.slice(2);
if (!frontend || !["--cross-origin", "--same-origin"].includes(mode)) {
  console.error("Usage: pnpm check:static-backend <frontend-origin> [--same-origin | --cross-origin]");
  process.exit(2);
}
const origin = resolveBackendOrigin(frontend);
const requireCors = mode === "--cross-origin";
const backend = requireCors ? publicBackendOrigin() : origin;
if (requireCors && origin === backend) {
  console.error("This check requires distinct frontend and Backend origins.");
  process.exit(2);
}

const read = { method: "GET", credentials: false };
const auth = { method: "POST", headers: ["content-type"], credentials: true };
const probes = [
  { ...read, path: "/api/v1/public/categories", expectedStatus: 200 },
  { method: "GET", path: "/api/v1/auth/me", credentials: true, expectedStatus: 401 },
  { ...auth, path: "/api/v1/auth/login" },
  { ...auth, path: "/api/v1/auth/refresh" },
  { ...auth, path: "/api/v1/auth/logout" },
  { method: "GET", path: "/api/v1/auth/me", headers: ["authorization"], credentials: true },
  { method: "POST", path: "/api/v1/uploads/images", headers: ["authorization"], credentials: true },
  { method: "POST", path: "/api/v1/public/orders/create", headers: ["content-type"], credentials: false },
];

function headerTokens(value) {
  return (value ?? "").split(",").map((token) => token.trim().toLowerCase());
}

async function probe({ path, method, headers, credentials, expectedStatus }) {
  const wireMethod = headers ? "OPTIONS" : "GET";
  const label = `${wireMethod} ${path}${headers ? ` [${method}]` : ""}`;
  let response;
  try {
    response = await fetch(new URL(path, backend), {
      method: wireMethod,
      redirect: "manual",
      signal: AbortSignal.timeout(8_000),
      headers: {
        Accept: "application/json",
        ...(requireCors ? { Origin: origin } : {}),
        ...(headers ? {
          "Access-Control-Request-Method": method,
          "Access-Control-Request-Headers": headers.join(", "),
        } : {}),
      },
    });
  } catch {
    console.error(`${label}: FAIL (network/timeout)`);
    return false;
  }

  const errors = [];
  const allowedOrigin = response.headers.get("access-control-allow-origin");
  if (requireCors && allowedOrigin !== origin && (credentials || allowedOrigin !== "*")) errors.push("origin not allowed");
  if (requireCors && credentials && response.headers.get("access-control-allow-credentials") !== "true") {
    errors.push("credentialed CORS not enabled");
  }
  if (headers) {
    if (!response.ok) errors.push("non-2xx preflight");
    const allowedMethods = headerTokens(response.headers.get("access-control-allow-methods"));
    if (!allowedMethods.includes(method.toLowerCase()) && (credentials || !allowedMethods.includes("*"))) {
      errors.push("method not listed");
    }
    const allowedHeaders = headerTokens(response.headers.get("access-control-allow-headers"));
    for (const header of headers) {
      if (!allowedHeaders.includes(header) && (credentials || header === "authorization" || !allowedHeaders.includes("*"))) {
        errors.push(`header not allowed: ${header}`);
      }
    }
  } else {
    if (response.status !== expectedStatus ||
        !response.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      errors.push(`expected JSON HTTP ${expectedStatus}`);
    }
  }
  await response.body?.cancel();
  console.log(`${label}: HTTP ${response.status}; ${errors.length ? `FAIL (${errors.join("; ")})` : "PASS"}`);
  return errors.length === 0;
}

const results = await Promise.all(probes.filter((item) => requireCors || !item.headers).map(probe));
if (!requireCors) console.log("Same-origin checks proxy reachability and JSON 200/401 only, not session recovery or authorization.");
if (results.some((passed) => !passed)) process.exitCode = 1;
