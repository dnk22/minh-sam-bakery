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

## Status tracker

| Phase | Status | Evidence / next action |
| --- | --- | --- |
| 1–2 | Verified checkpoint | `7393285`; prior isolated route proof. The full-app checks below are separate. |
| 3A | **Production gate open** | No read access to a Backend repo or real staging cookie contract. Same-origin public reachability was verified only by read-only probes. See [handoff and acceptance matrix](static-export-backend-requirements.md). |
| 3B | Implemented on feature branch | Direct browser transport, protected CMS shell, feature adapters, runtime Landing data, protected preview and fixed query routes. Loopback fixture sessions do not authorize production. |
| 4 | Full static output enabled | Check clean build, offline build, static manifest, plain HTTP browser and Nginx HTTPS in [Static Export Readiness](https://github.com/dnk22/minh-sam-bakery/actions/workflows/static-export-readiness.yml). Remaining launch SEO in [routing decision](static-export-routing-poc.md). |
| 5 | CI/artifact gate | CI publishes the exact browser-tested full app and checksum manifest (7 days), never the isolated PoC or offline probe. Results are SHA-specific in the Actions run. |

**Production readiness: not approved.** Current Backend authentication, mutation safeguards and permissions still require real isolated staging acceptance, including cookie revocation, lost refresh response, protected media/upload and synthetic checkout. Routing redirects remain 302 until explicitly approved. No merge or production deploy.

### Local acceptance evidence

- Application migration checkpoint `d5cd93590cf0518c3e76ba0b624097327e706183`. Node 24.24.0 / pnpm 12.23.0 frozen install; lint, typecheck, navigation and **349/349** unit tests passed. Next 16.4.6 emitted **309 files / 9,386,471 bytes** in the fixture-safe build and verified 30 HTML/RSC entrypoint pairs. The clean offline probe emitted 309 files and made **0 Backend requests**; it is not the publication artifact.
- Full-app Chromium against plain static files and disposable API: **11 groups** at 1280 and 390 px, including identifiers first provided after build, encoded navigation/Back/Forward/reload, search and error recovery, two cart variants with selected-only order, 12 representative CMS screens, observed 403, HttpOnly cookie login/renewal, protected preview, revocation and clearing in a second tab. No real transactions.
- Nginx 1.26.3 tested over loopback HTTPS with full output: syntax, RSC and static files, legacy 302, forwarding, denied media and 401, no API cache, immutable assets, distinct missing-file/API responses. Live Backend check was read-only: categories 200; anonymous me 401. That does not satisfy real cookie or checkout acceptance.
- Remaining browser coverage: not exhaustive for every CMS write, protected storage provider, real upload or QR proof, and not Safari/physical mobile. The active gate for release is real staging verification of these contracts and SEO approval; no claim that a fixture result establishes either.


## Phase 6 — Final Hardening & Release Readiness

Final targeted source review baseline: efb07ac006838b7d56532108e5fac112058e8a33. Reported CI run 50231288170 passed; full fixture artifact 17197132707 (309 files, 9,386,471 bytes, 7-day retention). These are historical, SHA-specific results, not independent production acceptance. The review confirms the static configuration and transport architecture; no broad rewrite is requested. Findings below are risks or open acceptance gates, not all proven defects. Reproduce before changing behavior.

### Work items and acceptance criteria

| ID | Priority | Action / acceptance |
| --- | --- | --- |
| FA-01 | P0 | Separate fixture and release-candidate workflows/artifacts. Current fixture build intentionally blocks auth and checkout outside loopback. Build candidate with verified-backend flags only after documented real staging contract acceptance; use explicit approved environment/host allowlist, no secrets in NEXT_PUBLIC variables. Test exact candidate bytes on approved staging HTTPS, publish SHA/checksum/config manifest and longer retention. Until then prepare workflow but keep release gate closed. Never relabel fixture as production. |
| FA-02 | P0 | Complete Phase 3A real Backend auth acceptance: cookie attributes/scope, login, recovery, rotation, lost refresh response, revocation, CSRF/Origin, 401/403/423 and expiry. No JS-readable refresh tokens or weakened guards. |
| FA-03 | P0 | Verify Backend authorization for every protected resource and private media, including cross-account access and direct /uploads/ requests. Test relative and absolute asset URL handling, bearer forwarding and MIME checks; never leak tokens to external hosts. |
| FA-04 | P0 | Real staging upload, selected-cart checkout and QR/payment-proof acceptance with synthetic data. Verify Backend payload/price/stock validation, abuse limits and ambiguous outcomes. No real production mutations. |
| FA-05 | P1 / launch gate | Resolve canonical query URLs, published sitemap freshness, per-content metadata/OG/structured data, soft 404, robots/noindex and legacy redirects. Use Backend/hosting metadata solution if required without Next runtime; otherwise obtain explicit owner approval of limitations. Keep 302 until cutover approval. |
| FA-06 | P1 | Test concurrent refresh across tabs with and without Web Locks, Chromium and WebKit/Safari where available, token rotation, lost responses, login/logout races and account switching. Local fallback is not cross-tab locking; require safe Backend recovery or documented compatible strategy. Do not store tokens in localStorage. |
| FA-07 | P1 | Reproduce same-user role/permission changes and stale TanStack Query data. Invalidate or clear sensitive caches on authorization changes; cancel/fence in-flight requests, update guard and navigation. Verify no old privileged content after observed revocation. Backend remains authority. |
| FA-08 | P1 | Verify logout UI distinguishes local clearing from confirmed server revocation, including offline, timeout, reload and second tab. Maintain sign-out fence, offer safe recovery/revocation path; never claim revocation without evidence. |
| FA-09 | P1 | Audit XSS sinks in rich text/article renderer, theme JSON, URLs and CMS content. Validate/sanitize at appropriate boundaries. Harden Nginx CSP using Report-Only first, test Next hydration and allowed image/font/API origins, then enforce reviewed policy. Do not blindly add unsafe-inline or break rendering. |
| FA-10 | P1 | Agree Backend idempotency contract for order creation (key scope, TTL, payload mismatch, concurrent requests, lost response). Implement FE only against confirmed contract; preserve uncertain outcome handling and no blind mutation retry. Test duplicate submission and reload. |
| FA-11 | P1 | Add source/artifact secret scanning and dependency vulnerability audit with actionable severity policy and documented exceptions. Do not print secrets or suppress findings to pass CI. |
| FA-12 | P1 | Prepare atomic release directories/current symlink, checksum verification, Nginx syntax/smoke tests, rollback to previous compatible release and cache/old hashed asset retention. Rehearse locally/staging only; no production changes. |
| FA-13 | P2 | Measure per-route initial JS/transfer size and mobile LCP/CLS/INP (lab proxies clearly labeled); set evidence-based budgets, fix material regressions, preserve UX and shared architecture. Total out size is not per-user transfer size. |

### Execution order and gates

1. Start independent FE hardening FA-06–09, FA-11–13 and prepare FA-01 workflow and FA-05/10 contract work immediately. Continue even if Backend/staging unavailable. Keep fixture safeguards intact.
2. Coordinate Backend owner for FA-02–04 and FA-10, and SEO owner for FA-05. If access is missing, record exact dependency, owner, evidence and next action; do not fabricate acceptance.
3. Run full frozen install, lint, typecheck, unit tests, navigation, static build, clean Backend-offline build (zero Backend calls), output verification, full browser regression and Nginx HTTPS checks. Expand coverage for all affected modules and security cases; distinguish actual browser/device coverage from simulations. Fix failures without disabling tests.
4. Only after real staging gates pass, build and test exact release candidate, verify artifact checksum and rollback rehearsal. No merge, main/source-only edits, production deployment, permanent redirects or production mutations without separate authorization.
5. Update tracker with each FA ID, status, commit, test evidence and remaining blocker; push logical commits to feat/static-export, verify CI. Final Vietnamese report must distinguish technical completion, hardening completion and production readiness. Do not stop at a plan or claim production-ready from mocks.

| Phase | Status | Next action |
| --- | --- | --- |
| 6 — Final hardening | Independent changes landed on this branch; launch gates below remain open | Run exact-SHA [fixture CI](https://github.com/dnk22/minh-sam-bakery/actions/workflows/static-export-readiness.yml). |
| 7 — Real staging and release candidate | Blocked; release build/publish gate closed | Backend owner and PO to provide an isolated approved HTTPS staging origin, disposable accounts, accepted contract, then exact staging-byte attestations. |
| 8 — Production cutover | Handoff prepared; not authorized | Review [release runbook](static-release-runbook.md), host compatibility, SEO decision, monitoring and rollback. No changes applied to real infrastructure. |

### Phase 6 action tracker

Evidence applies to the source changes named below; use the SHA shown on the CI run and the
manifest inside the downloadable package for exact artifact attribution. A fixture result does
not satisfy Phase 7 or authorize Phase 8. The branch contains separate commits for CMS/content
hardening, CI/release controls, and CSP plus narrow lockfile remediation.

| ID | Status and evidence | Remaining gate / owner |
| --- | --- | --- |
| FA-01 | **Prepared, closed.** Distinct named full-app fixture artifact (7 days); manifest says fixture and records same-origin/loopback-only config. Release gate defaults to an empty approved-host list, verifies exact SHA and evidence, and cannot build/upload/deploy. Verified mode also requires an exact build-time HTTPS document/API origin. | Release owner: protect and register the staging environment/workflow, record verified contracts, connect exact-byte test and candidate publication with approved retention; no release candidate exists. |
| FA-02 | **Blocked, Backend**. Read-only admission: categories JSON 200 and anonymous me JSON 401; disposable-cookie and locked/expired flow tests are not Backend contract proof. | Backend owner: accept cookie/rotation/recovery/revocation, CSRF and 401/403/423/expiration matrix on isolated staging. |
| FA-03 | **Frontend/host hardening done; real ACL blocked.** Relative and approved absolute asset paths use a single restricted bearer route; external URLs receive no bearer. Active MIME rejected, upstream cookies omitted, media documents sandboxed. Unit and Nginx fixtures exercise deny/allow, no-store and header behavior. | Backend owner: exercise every protected resource and direct uploads for anonymous, insufficient rights, cross-account and revoked identity. |
| FA-04 | **Blocked, real mutations only.** Fixture browser verifies selected-only order with correct quantity; real upload, QR/proof, pricing/stock and abuse safeguards remain unverified. | Backend owner and QA: disposable accounts/orders only; follow the staged mutation matrix. |
| FA-05 | **Frontend regression fixed; SEO launch gate open.** Legacy map no longer treats Create Post as an ID; regression checks slash/query and positive legacy redirect. Query-shell/robots limitations and sitemap contract documented. | SEO owner/PO: approve limitations or supply published sitemap and a per-record metadata/status solution. Keep public redirects off/temporary until separately approved. |
| FA-06 | **Fixture verified; real rotation open.** Chromium checks simultaneous recovery with Web Locks and fail-closed behavior after the fixture commits rotation but withholds the new cookie; manual re-login works with Web Locks disabled. Stale-account and revision fencing covered. | Backend/QA: concurrent same-cookie rotation, actual lost response and independent mixed-browser/Safari run on HTTPS staging. No shared lock is assumed when Web Locks are unavailable. |
| FA-07 | **Frontend verified.** Identity scope includes principal, role and unique sorted permissions; reads are cancelled/fenced and sensitive queries and protected UI are reset on observed change. Rechecks on focus or protected 403; no denied write replay. Unit and fixture browser checks cover same-user demotion. | Backend must continue enforcing permissions; verify against real roles/resources. |
| FA-08 | **Frontend verified.** Revocation confirmation derives from the actual result and matching nonsecret sign-out generation, not a query parameter. Unconfirmed result persists without restoring the local session; second tab clears protected UI. | Repeat offline/timeout and actual revoked-session acceptance in staging; urgent unconfirmed revocation goes to admin, not a blind retry. |
| FA-09 | **Source hardening and CSP observation staged.** CMS editor/preview link policy aligned; rich-text sinks retain allowlisted sanitizers, theme CSS keeps typed colors/fonts; raw media is sandboxed. Report-Only observes inline Next bootstrap while fixture hydration works; it does not enforce the candidate script/style policy. | Security/hosting owner: collect violations and verify real content/font/image/connection origins; only then review enforceable policy. |
| FA-10 | **Awaiting Backend contract.** Idempotency scope, TTL, payload mismatch, concurrent/lost-response and lookup semantics documented as proposed. Existing duplicate guard and ambiguous-outcome hold remain; no new header, endpoint or mutation replay. | Backend owner to approve/document and verify the actual contract using disposable data. |
| FA-11 | **Gate in CI.** Source and exact unpacked artifact scans; lock-only cross-spawn and semver fixes. Advisory gate fails on high/critical or unavailable report. Two moderate minimatch dev-tooling advisories remain visible, not suppressed. | Dependency owner: review upgrade to parent tooling with minimatch 11.0.8+; branch CI uses trusted checked-out globs only. No runtime packages added. |
| FA-12 | **Local rehearsal passed.** Checksummed full exports, reject wrong manifest without moving the symlink, Nginx HTTPS A→B→A and retained hashed assets. No real host/application changes. | Release owner: rehearse with exact real candidate on approved staging and confirm rollback compatibility/retention. |
| FA-13 | **Lab baseline and budgets.** Disabled eager cross-route prefetch in the shared Landing navigation and home CTAs using the Next Link public API. Cold 390px Chromium/4× CPU, per-route JS gzip and transfer bytes, LCP/CLS and observed interaction (not field INP); fixture CI uploads the metrics JSON and checks per-route gzip JS budgets. | Compare against real staging/network and field telemetry if authorized; no new analytics in this branch. |

The first lab run's initial gzip JS was approximately 292/496/479/468/291 kB for home,
category, product, journal and CMS login; caps are 325/550/530/520/325 kB respectively.
Its LCP was 0.8–2.3 s and CLS 0–0.023. Initial transfer stops before the test interaction; the lab checks that input does not navigate and add a second route. Local resource transfer is uncompressed and is not
representative of a CDN or user network. Tap latency is a lab observation only, not field INP.
Review exact CI performance JSON and compare on like-for-like runners, not total export size.

Advisory follow-up: minimatch 10.2.6 dev tooling remains affected by
GHSA-c859-jr93-m5j4 and GHSA-g3hv-75wg-m249. Do not accept privileged untrusted glob patterns
or arbitrary PR data in build tooling. Upgrade and re-audit before operational use outside
this scope. No allowlist hides these advisories.


## Phase 6.1 — SPA Authentication Compatibility (owner-approved temporary architecture)

Decision after checkpoint 47229a9: keep full Next.js static export and same-origin Nginx proxy, use existing Backend bearer/JSON token contract without requiring Backend changes. This section supersedes earlier mandatory cookie-session/no-JS-refresh-token requirements and cookie-specific release gates for this temporary SPA mode only. All other security, business, SEO, staging and deployment gates remain. Owner accepts increased XSS exposure of refresh tokens in sessionStorage; do not claim equivalence to HttpOnly cookies. Preserve historical evidence above, revalidate affected items. No Vite rewrite, Next runtime, BFF, production changes or main/source-only edits.

### Implementation

- Read minh-sam-openapi.json and current auth/session/transport code, Backend handoff, fixture, release workflow and runbook. Verify actual live contract with authorized read-only probes and disposable staging credentials when available. Swagger may be stale.
- Login POST /api/v1/auth/login returns data.accessToken, refreshToken, expiresIn, user. Refresh POST /api/v1/auth/refresh sends {refreshToken}, receives both tokens and expiresIn. Logout POST /api/v1/auth/logout sends bearer access token plus {refreshToken}, expects revoked boolean. GET /api/v1/auth/me uses bearer. Preserve envelope validation and error semantics; never invent endpoints. No cookie credentials in SPA mode.
- Access token memory only; refresh token sessionStorage only, never localStorage, IndexedDB, URL, logs, query cache, static output or cross-tab messages. Handle storage unavailable by failing safely or explicit memory-only session. Validate tokens and expiry, atomically replace rotated refresh token, fence stale results after logout/account switch. Recover on reload, recheck user and permissions before showing protected UI. Do not promise persistent login after tab closure.
- Single-flight refresh within tab; sessionStorage is per-tab but may be copied by opener/duplicate-tab behavior. Prevent opener copying where controllable, test duplicated tabs, concurrent rotation and lost response; Web Locks alone cannot synchronize per-tab rotated tokens. Fail closed and require re-login when recovery cannot be proven; never share refresh tokens via localStorage/BroadcastChannel. Use only nonsecret cross-tab invalidation signals, preserve logout/account-change fences and clear sensitive caches. Define independent tab/session behavior explicitly and test with/without Web Locks.
- Logout must capture necessary credentials before local clearing, handle expired access token only via confirmed contract and bounded safe recovery if appropriate, distinguish local logout from actual server revocation. Never blindly replay writes or logout on ambiguous result. Preserve permission fingerprint, cancellation, protected assets, rich-text sanitization and CSP hardening; review XSS risks given JS-readable refresh token. Do not weaken other security controls.
- Reuse existing feature modules, hooks, utils and transport. Remove obsolete cookie-specific runtime paths or isolate them clearly if justified for future migration; no silent insecure fallback. Update env flags, fixture and release gates to explicitly select SPA bearer mode; fixture remains loopback-only, candidate remains approved HTTPS origin-bound. Keep checkout gate independent.
- Update Backend requirements, README/env example, Nginx docs, runbook, release evidence schema, CI and all affected tests to reflect this decision. Remove obsolete mandatory cookie acceptance from active gates, not historical records. No Backend edits requested.

### Validation and completion

Run frozen install, lint, typecheck, full unit tests, navigation, full static build, offline build (zero Backend calls), artifact scan, dependency audit, performance budgets, Chromium desktop/mobile and WebKit HTTPS where available, Nginx integration and rollback. Add tests for login/refresh/logout JSON contracts, token rotation, storage denial, reload, expired access, concurrent 401, duplicate tabs, logout races, stale responses, permission changes, no token leaks and no mutation replay. Preserve all unrelated regressions. Publish exact-SHA full fixture artifact with manifest/checksum and verify downloaded bytes.

Phase 7: verify actual existing Backend on approved HTTPS staging with disposable credentials and synthetic data: SPA auth, revocation, permissions, private assets, upload, checkout/QR, pricing/stock and ambiguous order outcomes. No mandatory Backend rewrite; if contract mismatch cannot safely be resolved in FE, document exact blocker rather than inventing support. Idempotency remains a proposed Backend enhancement; if unavailable, preserve duplicate guard and uncertain-outcome hold and require owner acceptance of residual risk before release. SEO gate remains unchanged. Prepare production candidate workflow now; only publish approved candidate after required real acceptance, test exact candidate bytes on staging and rehearse rollback. Do not deploy production, merge or enable permanent redirects without separate explicit authorization.

Execute all independent work without waiting for staging access; commit logical changes, push feat/static-export, verify CI, update FA tracker with superseding SPA evidence and phase statuses. Report Vietnamese summary with exact SHA, CI/artifact links, tests, security tradeoffs, real vs fixture evidence, blockers and next action. Technical completion and production readiness must remain separate.

### Phase 6.1 execution tracker (supersedes cookie-specific acceptance above)

| Scope | Status / evidence | Real-staging dependency |
| --- | --- | --- |
| FA-01 / Phase 7 artifact control | Fixture uses `NEXT_PUBLIC_CMS_AUTH_MODE=spa-fixture` and checkout remains independently gated. Artifact is full `out/`, SHA/checksums and lab metrics; no private data, Next runtime, deployed app or production candidate. Prepared a separate SHA- and origin-bound staging build gate that cannot upload/deploy. | Configure the reviewed staging environment and follow the attestation runbook. The allowlist and recorded approval are empty now. |
| FA-02 / FA-06 / FA-08 SPA auth | Swagger JSON login/refresh/logout and authenticated me. Access only in memory; replace the refresh credential in per-tab sessionStorage. Consume before requesting rotation so network ambiguity cannot cause replay. Real authorization and revocation are still Backend-owned. A clean tab has no session; a copied tab may win or lose rotation independently. No token crosses tabs. Explicit login replaces the local generation; logout clears credentials and UI before trying a single revocation with the captured pair. | Backend staging credentials and proof of expiry, rotation, 401/403/423, account switch and actual revocation; do not infer from a public readiness probe. |
| FA-03 / FA-07 protected scope | Existing role fingerprints, request cancellation and epoch fences retained. Private assets still use bearer only on approved API origin, raster MIME checks and the Nginx media sandbox. Same-tab preview removes the need for opener-based storage copying. | Verify real resource/action permissions, cross-account denial and private media ACL. |
| FA-04 / FA-10 transactions | Existing duplicate-submit guard, selected-cart behavior, and ambiguous-outcome hold retained. Checkout fixture is separate from CMS authentication. No new idempotency header or retry. | Real upload, checkout/QR, pricing and inventory checks using synthetic data; verified idempotency contract or explicit PO acceptance of residual risk if absent. |
| FA-05 / FA-09 public content and XSS | Existing query routes, temporary legacy redirects, sanitizer, no-store and sandbox remain. Report-only script policy is observation, not an enforceable mitigation. JavaScript-readable refresh storage is an explicit trade-off; do not claim equivalence to HttpOnly. | SEO owner decision; verify allowlisted real origins, CSP/XSS boundaries and stored-content handling on staging. |
| FA-11–13 operational checks | Source/fixture secret scans detect both access and refresh fixture material, existing advisory policy, performance budgets, exact file/hash inventory and local Nginx atomic rollback rehearsal. | Rehearse against exact real staging bytes. Two dev-only minimatch moderate advisories remain visible; no high/critical suppression. |
| Phase 8 | Handoff updated for SPA, atomic release pointer, assets, and rollback. No production authorization or deploy. | PO approval after real staging plus SEO/risk gates. |

**Real evidence within scope:** public same-origin `GET /api/v1/public/categories` returned 200 and anonymous
`GET /api/v1/auth/me` returned 401. No staging account was provided and no live auth,
payment, ordering, upload, or deployment was attempted. Swagger and the synthetic fixtures
are not proof of the actual Backend rotation or session lifetime.

**Evidence location:** use the exact head's [Static Export Readiness workflow](https://github.com/dnk22/minh-sam-bakery/actions/workflows/static-export-readiness.yml) and its fixture manifest.
The workflow keeps frozen install, lint/typecheck, unit/navigation, browser regression,
Nginx HTTPS, rollback, Backend-offline build, lab budgets and checksum gating.
Phase 6.1 changes do not retroactively turn the earlier cookie-fixture evidence into SPA acceptance.
