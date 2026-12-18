# Full Static Export — Completion Roadmap

This is the execution plan for all remaining phases on feat/static-export. It supersedes conflicting scheduling and routing proposals in earlier audit notes, not security requirements. Read static-export-migration.md, static-export-backend-requirements.md, static-export-routing-poc.md and deploy/nginx/README.md first. Fetch latest branch before editing. Phase 2 checkpoint: 7393285c26e467b8fd7c6ddb8382617886fe5419; reported 344/344 tests, CI run 50226291832, routing PoC artifact only. Verify current state rather than repeat completed work.

## Target and execution rules

Full CMS and Landing Next.js static export, Nginx HTTPS same-origin API proxy to a distinct Backend upstream, runtime business data, no Next server or BFF in final artifact. Backend public origin https://minhsambakery.vn; use relative API paths in production. Keep main, source-only, production and existing deployment untouched. Work on feat/static-export, commit logical phases, push without force or merge. No real orders, payments, uploads or mutations on production. Never weaken authentication to make export pass. Continue independent work when external dependencies are missing; do not stop at audit. Keep a phase status table in this document with commit, evidence, blockers and next action. Use actual contracts and existing shared components/hooks/services/types; avoid unrelated refactors.

## Phase 3A — Backend readiness (parallel external dependency)

Audit actual Backend source/OpenAPI and current BFF mapping. Confirm login, refresh, logout, me, role enforcement, protected assets, upload, checkout, Origin/payload/abuse safeguards and exact error envelopes. Backend must own HttpOnly Secure refresh/session cookie, appropriate SameSite/Path/expiry, rotation/revocation, safe recovery after lost refresh response, CSRF/Origin protection, no caching. Short-lived bearer access token may live in memory only; never persist refresh token in JS-readable storage. Same-origin production needs no CORS; allowlisted credentialed CORS only for approved cross-origin staging/dev. Verify HTTPS proxy preserves cookie, status, body and query. If authorized Backend repo and staging are available, implement on separate Backend branch and test there; otherwise document exact handoff and continue 3B using contract fixtures. No invented endpoints, no production changes. Gate: real staging login/reload/refresh/logout/revocation/401/403/roles/assets/upload/checkout with synthetic data and security checks. Mock success is not real acceptance.

## Phase 3B — Frontend migration (do not wait for 3A)

1. Reuse Phase 2 shared browser transport, relative paths, memory token, single-flight refresh, cancellation, normalized errors and stale-response protection. No automatic mutation replay on ambiguous failures. Audit every BFF consumer and maintain a mapping checklist.
2. Implement client auth provider/guard, safe return paths, session recovery, permissions, logout cache clearing and cross-tab behavior; no protected content flash or private static HTML. Backend remains authorization boundary. Test concurrent 401, expired/revoked sessions, outage and logout races.
3. Migrate all CMS modules: dashboard, products, categories, orders, posts/article layouts, themes, users, roles, permissions, banners, notifications, settings/configuration, uploads/assets. Preserve TanStack Query invalidation, filters, pagination, forms, modal/skeleton/loading behavior, responsive layout and default Amber theme.
4. Migrate Landing layout/home/about/catalog/category/product/variants/search/news/article/cart/checkout/payment/banner/theme/preview. Fetch live prices, stock, theme and payment data at runtime. Preserve selected-cart checkout, validation, loading, retry semantics, image sizing/fallback and distinguish empty/not-found/outage. Preserve checkout safeguards at Backend before production cutover.
5. Adopt existing tested query-shell route builders and Nginx redirect map as source of truth (do not invent competing paths). Expected category /danh-muc/chi-tiet/?slug=..., product /danh-muc/san-pham/?category=...&slug=..., article /tin-tuc/chi-tiet/?slug=..., preview /theme-preview/?id=..., CMS post /cms/posts/chi-tiet/?id=...; fixed order views retain paths. Verify actual helpers, trailing slashes, encoding, safe return URLs, internal links, breadcrumbs, direct reload/back/forward and new IDs after build. No generic SPA rewrite or private Next internals. Legacy redirects remain 302 until production approval.
6. Use mock Backend implementing documented target contract for full-app static development. Remove runtime BFF/server dependencies from export target once consumers migrated; if real Backend remains blocked, retain existing deployable server baseline in Git history or explicit transitional build mode, not in final static artifact. Clearly label mock-verified output non-production-ready. Do not expose insecure fallback.

## Phase 4 — Full export, SEO and regression

Enable output: "export", trailingSlash and unoptimized images as appropriate. Preserve Turbopack/CSS Modules rules; replace runtime cookies/headers/connection/cache tags/server-only imports/route handlers and incompatible cache/prefetch settings. No runtime Next functions in out/. Audit public environment variables and emitted HTML/JS for secrets/private data. Offline build cleans .next and out and makes zero Backend calls; distinguish Backend-offline from full network-offline fonts. Update scripts and architecture assertions without dropping regression coverage.

SEO: implement fixed-route metadata, canonical query URLs, noindex protected/preview pages, robots and published-content sitemap contract (prefer Backend-generated sitemap; snapshot only with documented freshness). Evaluate per-content Open Graph/social preview, structured data and HTTP status limitations of client shells; do not claim client title equals SSR or client not-found equals HTTP 404. If per-content server-generated metadata is required, document compatible Backend/hosting solution or explicit owner approval of limitation before production. Verify redirects preserve needed query keys and exclude API/assets; no permanent redirect until approved.

Run pinned frozen install, lint, typecheck, full unit tests, navigation validation, mode-aware Backend readiness, build, build:offline, static output checks. Serve actual full out/ via static HTTP and Nginx HTTPS, never next start. Browser regression desktop/mobile: all CMS modules and auth, public routes, direct reload, back/forward, Vietnamese/encoded queries, new slug/ID after build, invalid routes, outage/recovery, theme/images/uploads/cart/checkout with fixtures. Verify missing assets/API never return HTML, no cache for private/API/auth, immutable hashed assets, conservative HTML caching, CSP and security headers, no proxy loop. Run real staging acceptance separately when available. Fix failures, do not disable tests.

## Phase 5 — CI, artifact and handoff

Update feature-branch CI to run full static build and browser tests, publish exact-SHA full out/ artifact (not PoC), optionally Nginx templates, manifest/checksum, file count, byte size and retention. Exclude secrets, node_modules, .next/server and private data; do not commit out/ to source. Verify downloadable artifact and static serving from it. Update README, env example, developer deployment/architecture guides, Backend contract, routing/SEO decision, Nginx configuration, rollback guide and checklist. Push branch and verify CI run. No production deployment or merge; prepare cutover/rollback steps for owner approval.

## Completion gates

Technical completion: full CMS/Landing out/ exists, no Next runtime, all quality and mock browser gates pass, new content works without rebuild, no security regression, artifact and docs published. Production readiness: additionally real Backend staging contract and Nginx integration pass, real session recovery/permissions/upload/checkout verified safely, SEO limitations resolved or approved, deployment/rollback reviewed. Production cutover itself requires separate explicit authorization. If external blocker persists, finish all independent technical work, report precise unmet gate, evidence, owner and next action; never mark production-ready.

Final Vietnamese report: branch/HEAD/commits, phase status, module migration coverage, routing/SEO decisions, Backend contract and real vs mock results, each validation command, browser coverage, full out/ size/count/checksum, CI and artifact links, blockers, technical completion and production readiness separately. No generic plan-only response.

## Status tracker (initial)

| Phase | Status | Evidence / next action |
| --- | --- | --- |
| 1–2 | Reported complete | 7393285; routing PoC only; verify checkpoint |
| 3A | External gate open | Backend source/staging not yet available per report |
| 3B | Pending | Start immediately using contract fixtures |
| 4 | Pending | Full static output and regression |
| 5 | Pending | CI artifact and deployment handoff |
