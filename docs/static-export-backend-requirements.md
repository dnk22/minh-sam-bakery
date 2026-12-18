# Backend handoff: Minh Sâm Bakery static CMS and Landing

## Proven today

Application branch `feat/static-export`; production target `https://minhsambakery.vn`. The new deployment model is Nginx serving static files and forwarding only the approved API namespace to a private Backend listener. It does not synthesize cookies, turn response JSON into a session, decide permissions or implement Next BFF recovery.

The checked-in [OpenAPI](../minh-sam-openapi.json) and [former Next adapter](https://github.com/dnk22/minh-sam-bakery/blob/7393285c26e467b8fd7c6ddb8382617886fe5419/src/cms/features/auth/api/auth.server.ts) agree on these contracts:

| Operation | Existing request and result |
| --- | --- |
| Login | `POST /api/v1/auth/login`, JSON email/password; returns access token, refresh token, expiresIn and user. |
| Refresh | `POST /api/v1/auth/refresh`, JSON refreshToken; returns access token, refresh token and expiresIn. |
| Logout | `POST /api/v1/auth/logout`, bearer and JSON refreshToken; returns revoked. |
| Current user | `GET /api/v1/auth/me`, JWT bearer; returns user, role and permissions. |
| Uploads | `POST /api/v1/uploads/images`, multipart with bearer. Confirm exact allowed folders, policy sizes and access URLs in staging. |
| Public | `/api/v1/public/**`, including categories, catalog, published articles, theme, payment and order flows; order creation is a JSON POST. Confirm upload and QR contracts against the checkout adapters, not merely CORS. |

The OpenAPI declares JWT bearer access tokens. Refresh tokens are documented as opaque strings to the client; their encoding, actual TTL and server rotation/revocation guarantees were not verified without Backend source/staging. The example access-token expiration is not a production guarantee. No cookie response contract exists in OpenAPI. Next's BFF currently reads the JSON tokens and issues its own HttpOnly cookies. Auditing the plausible Backend repository did not return readable source; no Backend repository, settings, or production data were changed.

On 2026-12-18, same-origin admission on the public API host returned JSON 200 for categories and JSON 401 for anonymous current user. This proves endpoint reachability and absence of anonymous access to that response; it does not prove the proposed upstream topology, credentialed login, cookie rotation, authorization or full static deployment. Cross-origin readiness previously failed for approved probes and remains required only for different-origin environments.

## Required Backend contract (proposal until approved and implemented)

1. Give browser CMS login/recovery/logout a documented cookie-session contract. Backward-compatible endpoints or a versioned mode are acceptable. Publish the final OpenAPI and safe fixture response schemas; do not infer names or shapes from the example proposal.
2. On login, server sets a host-only `HttpOnly; Secure` refresh/session cookie and returns an access token and user only if bearer remains necessary. Do not include refresh values in browser-facing JSON. Align SameSite with topology (prefer Lax/Strict on same-origin as flows permit), choose the narrowest applicable path such as the auth prefix if resource APIs use bearer, and ensure logout deletes the exact same cookie. Confirm max-age, absolute/idle TTL, rollout and rollback compatibility with existing BFF.
3. Recovery must work with empty JS memory after hard refresh. Specify whether a non-rotating bootstrap/status endpoint is available; otherwise document rotation, replay and safe handling of concurrent tabs and a lost refresh reply. Revoke the correct session on logout even with an expired bearer, and distinguish confirmed revocation from an unverified result; browser can discard local state immediately without misreporting Backend revocation.
4. Require HTTPS, enforce a precise trusted-Origin/CSRF policy on cookie-bearing mutations, reject untrusted Origin including login CSRF, and use a server-side CSRF token or equivalent proven mitigation where needed. Define how browser same-origin requests provide the CSRF value. CORS is not CSRF protection. Return `Cache-Control: no-store` for auth and private API; retain actual 401/403 status and envelope, including error handling when access/multipart requests fail. Backend must enforce resource + action for all protected endpoints, including preview and protected images; hiding controls is not authorization.
5. For staging/dev only if origins differ: allow approved exact origins and required methods, `Authorization` and `Content-Type` headers, handle unauthenticated OPTIONS, set `Vary: Origin` as applicable and return CORS headers on errors. Credentialed cross-origin traffic cannot use `*`. Do not design around third-party cookies for production: Nginx routes same-origin.
6. Inventory the exact API endpoints and assets to expose. Origin upstream must be the approved private Backend target, never the public frontend DNS name. Decide whether any storage/media URL needs an explicit safe proxy route. Require separate acceptance for rate limits, upload limits, client aborts, health and observability; no tokens/PII in logs. Preserve order-origin validation/payload checks and no ambiguous mutation retries when removing the checkout BFF.

## Acceptance matrix (disposable staging accounts and data)

- Login returns expected user and no refresh token in response JSON. Browser verifies HttpOnly/Secure/SameSite/Path, production host-only scope and clean logout deletion; no credentials are exposed to JS-readable persistence or build artifacts.
- Refresh/bootstrap from a clean tab, hard reload and concurrent tabs. Expired bearer, expired or revoked cookie, network failure, lost reply and token replay simulation: no infinite retry or old principal resurrection. Verify closed/locked accounts and lost refresh race; rotate or use non-rotating bootstrap according to the signed-off contract.
- Anonymous protected read and mutation → 401; authenticated missing role/action → 403; permitted user can operate only on allowed resources. Draft theme and protected assets never become public. Session switch/logout invalidates authenticated query cache and fences in-flight responses, including across tabs; only non-secret synchronization signals.
- Origin/CSRF negatives for login/refresh/logout and writes, allowed same-origin positives; cross-origin allowed/denied preflights separately. Verify JSON 401/403 and no-store through Nginx rather than treating HTML/404 as empty state. No proxy retries on ambiguous upload or order request.
- Authorized multipart upload and harmless rejection cases, runtime public catalog/content and a post-build identifier, staging order/payment flow with fixtures only; no real payments or production mutation.

```sh
pnpm check:static-backend https://minhsambakery.vn --same-origin
NEXT_PUBLIC_BACKEND_BASE_URL=https://staging-api.example.com pnpm check:static-backend https://staging.example.com --cross-origin
```

The checks are read-only reachability/CORS probes, not substitutes for this acceptance matrix. ### Candidate fixture protocol (not proof of Backend support)

The candidate uses the documented auth paths with an explicitly gated cookie variant: login retains email/password and returns `accessToken`, `expiresIn`, `user` plus a Backend-owned cookie; refresh/logout POST an empty JSON object with that cookie. Refresh returns `accessToken`/expiry and then the browser verifies `GET /api/v1/auth/me` with Bearer. Logout requires confirmed `revoked`; otherwise the visible notification distinguishes local sign-out. The browser rejects a refresh token in JSON. Existing deployed JSON-pair endpoints have **not** been converted here. If staging delivers a different verified contract, adapt the single session adapter rather than add a permissive fallback.

For private media, a same-origin read of the existing `/uploads/**` namespace carries bearer into Backend; data becomes a revocable image Blob, never a URL containing a credential. Backend must enforce per-resource ACLs for files, distinguish published assets from private order receipts, and reject direct anonymous private access. Do not serve an unrestricted static storage directory. Enforce draft theme mutation rules atomically at Backend, and preserve the replaced BFF's order payload/Origin/size and receipt MIME/signature/rate limits at Backend. The browser checks are not the security boundary.

Do not opt in to `verified-backend` or cut over until approval and real staging tests. The loopback fixture gate cannot authorize a public origin.
