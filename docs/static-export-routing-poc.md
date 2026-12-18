# Static routing PoC (Phase 2)

**Scope:** isolated fixtures, not app migration, live Backend, or production authorization. Built with Next.js 16.4.6 App Router, React 19.3.0, `output: "export"`, `trailingSlash: true`. The only detail route compiled was `/chi-tiet/`. Serve uses a plain Node file server, not Next server. Mock fixture records are served by a separately invoked post-build process; strings are absent from static files and there is no build-time API request. The demo theme is synthetic public data; the real theme preview must remain authenticated.

## Experimental comparison

1. **Pretty paths:** simulate an Nginx HTML rewrite of category/product/article/theme deep links to `/chi-tiet/index.html`, preserving the browser URL. A client effect extracts decoded path segments. Do not rewrite missing assets or RSC text to HTML.
2. **Fixed route and query:** use a real exported route with `useSearchParams` under Suspense, and route links built to that real route. Next serves generated RSC payloads for the known route; record identity is exclusively client-side.

## Observed Chromium/Playwright results

- Direct and reload passed on `/danh-muc/banh-ngot`, `/danh-muc/banh-ngot/san-pham-moi`, `/tin-tuc/bai-viet-moi`, and `/theme-preview/123` with fixture data unavailable to the build.
- Direct and reload also passed encoded Vietnamese category `/danh-muc/b%C3%A1nh%20ng%E1%BB%8Dt?filter=hot` (filter preserved), missing record (distinct not-found state), API 503 (distinct Backend unavailable state) and slashless query shell (308 to slash version; query preserved).
- Fixed query shell via `next/link` preserved JavaScript document context and passed category→product→Back→Forward; these changed records without reloading the document.
- Experimental pretty `next/link` produced HTTP **404** at `/danh-muc/banh-ngot/index.txt`, then a full-document fallback that cleared JavaScript document context. The HTML still worked, which is why checking only direct HTTP 200 is insufficient. No reliance on private Next APIs.

**Decision:** fixed exported query shells for application navigation, with explicit legacy redirects at the host. Configure temporary redirects while routes are experimental, preserving query values and verifying encoding; only ship permanent redirects once canonical routes are approved. Avoid redirect loops and do not map API/assets/RSC to HTML. Keep route builders central; launch needs updated nav/breadcrumbs and published sitemap/canonical plan. A client title is not equivalent to serialized Open Graph or a per-slug server-rendered canonical. Browser tests did not verify real production CMS, Backend, Nginx or search indexing.

## Application preparation

The central builders in `src/shared/routing/static-content-routes.ts` are covered for the planned real shell paths; they are **not linked from the current live route tree**. Existing URLs, dynamic metadata and protected previews are unchanged. The optional `deploy/nginx/legacy-content-routes.conf.example` passed local Nginx syntax and 10 HTTP assertions (5 route redirects, 5 no-redirect exclusions: query shells, RSC, API and assets). The duplicate input query Slug never replaces the path-derived identity, which is first in the query. Redirects are 302 and disabled in the shipped example pending real target pages. The tiny fixture's generic `/chi-tiet/` tests Next navigation mechanics; its files and synthetic API are not the Bakery application.


## Application candidate follow-through

The fixed shells are now the actual application entrypoints. The Nginx example's optional 302 include is staged, not enabled on the public site. Internal navigation uses exported payloads for known routes, not a generic SPA rewrite. Browser-fetched detail still returns the shell's HTTP 200 for missing records and shows a distinct client state. Search, checkout, CMS and theme preview are not sitemap targets. Old links require the staging-verified legacy map.

A static title/description exists for each detail shell. This is not per-product/article Open Graph, JSON-LD, serialized canonical metadata, or a per-record HTTP 404. For production, obtain a Backend-owned sitemap restricted to published records and canonical query URLs; resolve or explicitly approve social/SEO limitations first. The artifact does not fabricate a sitemap or publish empty content as real records.

### Phase 6 SEO handoff

The identity in a query-shell URL is the normalized category/product slug pair or article slug
from the central route builders. Never publish one canonical pointing all records to the same
queryless shell. The sitemap, when delivered by Backend or hosting, must emit only valid public
canonical identities at the approved origin, drop tracking/filter keys, include real last-modified
timestamps when available, and retire URLs promptly upon unpublishing. Verify duplicate, Unicode,
renamed/unpublished and post-build slugs against real publication state. Robots has no fake
sitemap; CMS, preview, checkout and search are not sitemap candidates.

A static shell cannot emit per-record metadata, structured data or a real HTTP 404 for an unknown
query identity. For launch either approve those limitations explicitly or provide a reviewed
Backend/hosting solution for verified published records (status, canonical, metadata and OG/JSON-LD)
without Next runtime. Compare View Source, crawler fetches and social link previews on staging.
Keep the host redirects temporary and off in public until approved; the CMS Create Post path
is explicitly excluded from the legacy ID map.
