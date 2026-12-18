# Minh Sâm Bakery — Static export migration

> Historical design/evidence. For the current static CMS SPA bearer mode and
> release gates, use [Phase 6.1](static-export-completion-roadmap.md#phase-61--spa-authentication-compatibility-owner-approved-temporary-architecture)
> and the [Backend acceptance matrix](static-export-backend-requirements.md).
> Earlier cookie-specific requirements below are not active for this mode.

**Current candidate:** the migration branch now exports the full app. The old runtime is React/Next source history, not part of `out/`. See the [completion roadmap](static-export-completion-roadmap.md) for evidence and remaining release gates.

## Historical audit (pre-cutover)

Audit baseline: `feat/static-export` at `b2c8e8a43c4d56276d9394ead9722dcffc020f92` (Next.js 16.4.6). The statements in this historical audit describe that revision, not the current candidate.

## Current architecture and affected areas

| Area | Implementation at audit | Work required for export |
| --- | --- | --- |
| Transport and assets | `src/lib/api/backend-client.ts` and `client.ts` are server-only; shared `transport.ts` validates envelopes, accepts queries, cancellation, timeout and multipart. `asset-url.ts` resolves relative URLs and preserves absolute CDN URLs. CMS asset route streams protected images. | Reuse the transport and DTO/asset mapping. Add credential handling only for the confirmed Backend session endpoints. Do not duplicate clients, expose token-bearing asset URLs or create a separate browser retry loop. |
| Auth and CMS layout | `src/proxy.ts` checks cookie presence and preserves safe return paths; protected layout reads request headers and resolves the user using the Next session adapter. `src/cms/features/auth/session/` stores Backend tokens in HttpOnly cookies and coordinates refresh. | Gate client rendering until session and permissions resolve; no private data in emitted HTML. Preserve safe return URLs and authorized Backend 401/403 handling. The client permission guard is not an access-control boundary. |
| CMS data | 40 runtime routes under `src/app/api/cms/`: login/me/refresh/logout, dashboard, products, categories, orders, posts, themes, users, roles/permissions, banners, notifications, configuration and uploads/assets. Feature `*.server.ts` and `*-bff.ts` forward authenticated requests and normalize failures, including exact safe-replay conditions. | Move consumers individually to the shared transport, preserving schemas, permission decisions, TanStack Query invalidation, upload semantics and errors. Delete BFF only after all consumers have migrated. Never replay a write on ambiguous timeout/401. |
| Landing | Request-time `connection()` in shared layout and content pages; category/product/article metadata uses Backend details. Catalog, journal, search, banners and active theme use server-only adapters; some calls use React cache, Next cache tags or `use cache`. Existing retry uses `router.refresh()`. | Static shell and immediate browser reads with per-resource TanStack Query keys and explicit loading, empty, not-found and service error states. Pricing, inventory and payment information must not come from static HTML. Derive active theme after load using existing token validation and safe default. |
| Checkout | Three runtime handlers under `src/app/api/public/`: order creation, payment QR, receipt upload. Current order handler checks Origin and payload before forwarding. | Confirm Backend enforces origin/payload/abuse safeguards before removing those checks. Keep ambiguous-order status and no automatic mutation retry. Verify order/receipt only in staging with synthetic data. |
| Images, styles, builds | Next Image consumers in CMS/landing; `next/font/google` fetches font data at build. Next config has Cache Components, Partial Prefetching, CMS no-store runtime headers and custom Turbopack Tailwind rules. No tracked sitemap/robots handlers were found. | Validate unoptimized/CDN image behavior and protected asset delivery; preserve aspect ratio and CSS Modules rule. Remove unsupported runtime features only after migrating. Host security and cache headers outside Next. Backend-offline build is not the same as network-offline build with Google fonts. |
| Tests and deployment | `tests/landing-prerender.test.ts` intentionally asserts current request-time/prefetch behavior. CI checks Next server output, not `out/`; current Vercel config and CI have non-frozen install settings. | Replace server architecture assertions with static output and no-data-leak assertions once export is enabled, without removing test coverage. Align CI pnpm with the pin and use frozen install, assert required entries and upload the exact `out/` artifact. |

Source audit also covered Next cookies/headers, dynamic params and search params, server redirects, request handlers, Next cache invalidation, upload paths, theme preview, checkout return-path validation, build scripts and route tests. No application Server Actions, `draftMode`, `unstable_cache`, or `generateStaticParams` were identified in the audited source. See the bundled Next.js 16.4.6 App Router guides and [static export reference](https://nextjs.org/docs/app/guides/static-exports).

## Live admission results and minimum Backend work

The Backend target is `https://minhsambakery.vn`. Read-only probes on 2026-12-18 used `https://minh-sam-bakery.vercel.app` and `http://localhost:4173` as origins. Public `GET /api/v1/public/categories` returned JSON 200 on the direct probe without an `Access-Control-Allow-Origin` header; unauthenticated `GET /api/v1/auth/me` returned JSON 401 likewise. Login/refresh/logout, bearer access, order and upload preflights did not pass the admission check. Statuses varied by probe (including 403/404); an HTTP 200 without CORS permission is not evidence that the browser may read the response. No actual login, order, receipt, token, or production data mutation was attempted.

The checked-in `minh-sam-openapi.json` declares bearer auth. `auth.server.ts` consumes access + refresh token JSON; refresh/logout send the refresh token as JSON and `me` uses a bearer token. There is no documented Backend cookie recovery contract to replace the Next BFF. Volatile refresh tokens would break reload/recovery, while persistent JavaScript storage would weaken the existing security boundary.

1. Allow exact approved frontend origins (staging first), with successful unauthenticated OPTIONS responses, needed methods and `Content-Type`/`Authorization`, proper `Vary: Origin`, and CORS on success **and** error responses. Credentialed auth requires an exact allowlisted origin plus `Access-Control-Allow-Credentials: true`; no wildcard or `no-cors` workaround.
2. Provide Backend-managed `HttpOnly; Secure` session/refresh cookies for login, refresh/recovery and logout. A bearer-only resource API may return a short-lived access token to memory, never a persistent refresh token to JS. Define a non-rotating session check or safe recovery when refresh replies are lost, ensure rotation/revocation semantics, validate Origin/CSRF for cookie-bearing mutations and avoid caching session responses. Prefer approved same-site HTTPS custom domains. An unrelated hosting domain cannot assume third-party cookies will be usable.
3. Verify real role enforcement, protected theme/asset access, unauthenticated/expired/forbidden responses, concurrent refresh and reload, and checkout safeguards in staging. Confirm the exact browser origins and contract before cutover.

```bash
NEXT_PUBLIC_BACKEND_BASE_URL=https://minhsambakery.vn pnpm check:static-backend https://STAGING-FRONTEND-ORIGIN
```

This script only sends GET and OPTIONS and does not read cookies, log response bodies or submit mutations. A pass is necessary for cross-origin transport, not sufficient proof of browser auth or business acceptance.

## Routing and SEO decision

Prefer fixed static shells with validated query keys for runtime content. It needs no catalog at build time. Treat the following as proposed, **not active**; do not change public URLs before a redirect map and smoke tests are ready.

| Current | Proposed |
| --- | --- |
| `/danh-muc/<categorySlug>` | `/danh-muc/chi-tiet/?slug=<categorySlug>` |
| `/danh-muc/<categorySlug>/<productSlug>` | `/danh-muc/san-pham/?category=<categorySlug>&slug=<productSlug>` |
| `/tin-tuc/<slug>` | `/tin-tuc/chi-tiet/?slug=<slug>` |
| `/theme-preview/<id>` | `/theme-preview/?id=<id>` (protected, noindex) |
| `/cms/posts/<id>` | `/cms/posts/chi-tiet/?id=<id>` (protected) |
| `/cms/orders/<view>` | Export the fixed known order views at existing paths; no arbitrary segment. |

Centralize links in `src/landing/lib/routes.ts` and the corresponding CMS route utilities. Preserve checkout return-path allowlists, query/history behavior and encoded slugs. Before launch, configure host-level redirects for legacy public paths preserving known query values without looping or matching static assets; validate each provider separately. Static rewrites to a generic `index.html` are not a proven Next App Router solution: the client needs route-matching RSC payloads. `generateStaticParams` alone requires build-time data plus rebuilds, and cannot serve new slugs immediately. Do not fetch private or volatile content at build time.

Use static metadata for fixed routes and honest canonical URLs; do not imply that client metadata is equivalent to server-rendered Open Graph, product structured data or per-content indexing. Prefer a Backend-generated public sitemap or approved build snapshot for published links; test search/share behavior before removing old metadata. Preserve protected preview noindex and reject missing/forbidden content without leaking drafts.

## Reversible preparation and cutover checklist

- [x] Default Backend origin moved to one shared resolver; `NEXT_PUBLIC_BACKEND_BASE_URL` contains only a public origin. Existing `BACKEND_BASE_URL` overrides the BFF connection during transition. Vercel project env inventory showed no override for either key and no hidden production entries at audit time. No hosting settings changed. A future export inlines the public origin at build time, so a different API origin requires a new build.
- [x] GET/OPTIONS admission check and isolated regression fixtures; offline build harness now cleans `.next/` and `out/` and overrides both origin inputs.
- [ ] Backend CORS, cookie-session and staging acceptance as above; no client-side refresh-token storage.
- [ ] Migrate CMS and Landing consumers, static route shells, theme loading and protected preview, image handling, and business validations before removing BFF.
- [ ] Enable `output: "export"`, select trailing slash behavior, and configure host redirects/headers and static file serving. For Nginx, serve route HTML/404 from `out/` with `try_files` and explicit legacy redirects, not a catch-all SPA rewrite. For Vercel, verify static `out/` output and zero frontend server functions. For Cloudflare Pages, verify the same artifact, redirect behavior and headers independently. None are tested here.
- [ ] Configure host security headers (review CSP `connect-src`, frame policy, nosniff and referrer policy). Keep content-bearing HTML conservatively cached; apply immutable caching only to hashed assets. No public caching of auth/API or preview responses. Keep last known server artifact and matching environment for rollback.
- [ ] Assert static paths/assets/404, no secrets/private CMS content, no Next server dependency. Serve `out/` via a static HTTP server, run desktop/mobile and new-slug regression against staging, then upload exact-SHA archive from CI. Do not create a Release or change production during this task.

No `out/` artifact is published while the admission gates are blocked. Existing Next.js server build remains the deployable baseline, not the migration deliverable.

## Validation of the preparation checkpoint

- pnpm 12.23.0 frozen install, lint, typecheck and navigation validation passed. The existing Next.js server build and Backend-offline build passed; the offline harness observed zero Backend requests.
- Unit tests: 329 passed, 5 failed. The same five failed independently at the untouched base (325 passed). They concern native banner confirmation, the login-hook signature assertion, the theme toolbar assertion, catalog count/link wording, and an obsolete discovery-card fixture path. Tests were not disabled; four added configuration/CORS tests passed.
- The cross-origin admission command exits 1 for both reviewed origins. No actual static build, static browser acceptance, out/ measurement or GitHub artifact exists. The current CI does not run on a push to this feature branch; no production deployment was requested.

## Phase 2: approved same-origin route

The cross-origin findings above remain valid for staging/alternate origins, but are no longer a production architecture blocker: same-origin reads reach the current API. See [Backend handoff](static-export-backend-requirements.md) for the remaining cookie-session and authorization gates and the [routing PoC](static-export-routing-poc.md) for the verified RSC failure of the HTML-only rewrite. The recommended deployment is Nginx serving the eventual out/ and proxying the approved Backend API scope. The [Nginx example](../deploy/nginx/README.md), legacy redirects, relative browser transport and routing helpers are prepared. Public catalog category pagination now has a shared server/browser adapter with mocked direct-read coverage; page consumers still use the existing server runtime. Backend session and the CMS/Landing route switch are not enabled.

The new feature-branch workflow runs app quality gates and separately builds and exercises a static routing fixture. Only the explicitly named routing PoC artifact is eligible for upload (7-day retention); it is not a deployable CMS/Landing version.
