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

The OpenAPI declares JWT bearer access tokens, opaque refresh strings from the
client's perspective, and a duration string for `expiresIn` (sample `15m`, not a
production TTL guarantee). The pre-export Next BFF read the JSON tokens and
issued its own HttpOnly cookies; no Backend cookie contract was part of the
documented API. Backend source, production settings and credentials were not
available and were not modified.

The December 18 read-only same-origin probe previously returned JSON 200 for
public categories and JSON 401 for anonymous current user. That proves endpoint
reachability and that the anonymous response contained no user data, not the
actual staged login, rotation, revocation or resource authorization contracts.
Cross-origin probes are required only for a genuinely separate origin.

## Active contract: owner-approved temporary SPA bearer mode

Phase 6.1 reuses the documented JSON/Bearer flow in the table above and removes
the former Phase 3/6 requirement for a new cookie API. The confirmed existing
contract is the goal: do not invent an endpoint, grant, or payload field if
Swagger and real staging disagree. No Backend changes are required merely to
adopt a compatible contract, and no Backend changes are requested here.

- `NEXT_PUBLIC_CMS_AUTH_MODE=spa-fixture` permits the disposable contract mock
  only on loopback. The real candidate must use `spa-bearer` on the exact
  approved HTTPS same origin, with the independently gated checkout mode left
  unchanged. Neither mode infers authorization from frontend data.
- Auth requests do not attach cookies. Login and refresh validate the token pair
  and expiry; login must verify current user before rendering protected UI;
  hard-reload recovery refreshes using the tab token and rechecks `me` and
  permission scope. No credentials in static HTML/config, authenticated query
  state, logs or telemetry, URLs, IndexedDB, localStorage, or tab notifications.
- Keep the bearer access token in memory, and store the refresh token only in
  that tab's `sessionStorage` to allow a hard reload. Replace it on a successful
  rotation; fail closed without recoverable storage/credentials. Do not promise
  persistent login after tab closure. Same-origin JS, including XSS, can read
  the refresh token. This is **not** equivalent to HttpOnly: keep rich-text,
  URL and media hardening and review CSP against the exact staging candidate.
- A successful explicit login announces a non-secret generation to invalidate
  prior local sessions on that origin. Independent tabs without credentials
  remain signed out. Browsers may give new opener/duplicate tabs a copy; they
  cannot receive a rotated token from their sibling. Best-effort isolation,
  response/permission fencing and fail-closed re-login are required. A single
  tab losing refresh must not clear another tab's successful session.
- Logout captures the current credentials only, clears local state/caches
  immediately, sends bearer and JSON refresh token if possible, and reports
  confirmed server revocation only on a valid `revoked: true` response.
  Missing/expired bearer, false, timeout, lost reply and denial are unconfirmed;
  do not fetch new tokens or blindly retry logout to manufacture confirmation.
  A global local fence cannot prove every old Backend session has been revoked.
- Require HTTPS, safe allowed Host/Origin policy and the actual Backend
  protection appropriate to JSON bearer and public order/receipt writes.
  Cookie attributes and cookie-specific CSRF are no longer bearer-mode release
  requirements; this does not waive protections for any remaining ambient
  credentials or anonymous form-abuse/Origin safeguards. Preserve 401/403/423,
  no-store, and Backend object/action authorization. No token values in
  transport, proxy or optional CSP reporting logs.
- For different-origin staging/dev only, test approved exact CORS origins,
  methods, `Authorization` / `Content-Type`, unauthenticated OPTIONS, errors
  and `Vary: Origin` as applicable. Same-origin HTTPS proxying is the release
  target and does not rely on third-party cookies.

## Real staging acceptance matrix (disposable accounts and synthetic orders)

1. Verify all four auth endpoints through the approved Nginx/HTTPS host.
   Confirm request JSON, envelope, expiry units/type, access/refresh rotation
   and 401/403/423 with values redacted. Sign in, hard reload, change role and
   demote the same account; only the current authorized UI and data may render.
   Confirm cookies are not required for the bearer requests.
2. Exercise blocked storage, clean independent/duplicate/opener tabs,
   concurrent 401, rapid login/logout/account switching and stale responses.
   Repeat with and without Web Locks and on Chromium and Safari/WebKit where
   available. A dropped refresh response may leave the tab with a consumed
   refresh token; it must stop and prompt re-login, not replay repeatedly or
   copy tokens across tabs. Check rotated-token rejection in staging.
3. With an active bearer verify confirmed revocation and denied later use of
   that refresh token; repeat expiry/offline/timeout/denied scenarios and
   confirm local clearing is not mislabeled as server revocation. Inspect
   fresh tabs, sensitive query cache, pending media reads and local session
   signals without recording credentials. Verify response data/auth/private
   resource headers remain `Cache-Control: no-store` behind the proxy.
4. Verify anonymous/forbidden/cross-account and revoked requests against the
   signed-off endpoint and asset matrix. Exercise staged direct upload limits,
   price/stock/totals recalculation, QR/payment proof, rate/abuse and ambiguous
   order outcomes with synthetic data. Review report-only CSP for real pages,
   script and rich-text behavior. Do not deploy an enforced policy without
   review or claim report-only prevents credential theft.
5. Record redacted evidence attached to staging host and exact source SHA.
   Meet SEO and order-risk acceptance separately. If live behavior diverges
   and cannot safely be supported in frontend, record the actual mismatch
   rather than broadening the protocol or using a fixture as approval.

```sh
pnpm check:static-backend https://minhsambakery.vn --same-origin
NEXT_PUBLIC_BACKEND_BASE_URL=https://staging-api.example.com pnpm check:static-backend https://staging.example.com --cross-origin
```

These versioned read-only reachability/CORS probes do not verify the staged
contract and never create production orders or sessions.

For private media, a same-origin read of the existing `/uploads/**` namespace carries bearer into Backend; data becomes a revocable image Blob, never a URL containing a credential. Backend must enforce per-resource ACLs for files, distinguish published assets from private order receipts, and reject direct anonymous private access. Do not serve an unrestricted static storage directory. Enforce draft theme mutation rules atomically at Backend, and preserve the replaced BFF's order payload/Origin/size and receipt MIME/signature/rate limits at Backend. The browser checks are not the security boundary.

Do not publish a candidate or cut over until approval and real staging tests. The loopback fixture gate cannot authorize a public origin.

## Phase 6 contract decisions still owed by Backend/SEO owners

### Protected resources, uploads and checkout

Sign off on an endpoint × identity × resource matrix, including a user with permitted actions,
a same-role user from a different account/owner, a demoted user, a revoked session, and anonymous
access. Cover list and item reads, writes, preview, upload and the direct media URL. Verify
relative and approved absolute upload URLs and allowed raster types, and verify that a denied
media request has no response bytes from the private object and is not cached. Nginx confines
returned media as defense in depth; it cannot establish object ownership.

Use disposable staging identities and orders. For pickup and transfer, prove that the Backend
recomputes line totals/availability from requested published SKU/variant and quantity; rejects
unexpected prices, stock conflicts and malformed or oversized input; binds receipts to the
proper session/order and enforces content signature, ACL, rate/size limits and duplicate
handling. Include a network failure after a staged commit; fixture-only behavior is not evidence.

### Order idempotency (proposal, not an implemented contract)

Backend owner must specify key transport, authenticated or anonymous checkout key scope,
retention/TTL and a safe status/reconciliation endpoint. Same key + same canonical payload
must return the original accepted outcome; same key + different payload must be rejected.
A concurrent same-key request must wait for or return a contractual in-progress result without
creating a second order. Persist deduplication and the order outcome in the same transaction,
including across process restarts; define expiry handling and rate/abuse limits. Staging must
demonstrate duplicate clicks across tabs, concurrent requests, payload mismatch, lost response
and reload. No new header, mutation retry, or lookup endpoint is enabled by this branch. Existing
ambiguous-outcome lock stays in place; the user should contact the store before placing a
second order when the result is unknown. If the existing API has no such contract, release
requires explicit owner acceptance of the documented residual risk and proof of the actual
front-end guard/hold behavior in staging.

### History

The earlier cookie fixture and Backend cookie proposal at [Phase 6 checkpoint
`47229a9`](https://github.com/dnk22/minh-sam-bakery/blob/47229a9cebf26b9be777742bd2ea1d819c6aeb77/docs/static-export-backend-requirements.md)
are historical evidence. They do not apply to the active Phase 6.1 SPA release
gate, and are not an active fallback.
