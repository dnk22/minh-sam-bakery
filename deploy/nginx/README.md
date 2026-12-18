# Nginx static hosting example

This is a staging template, not a production rollout. Include it under the Nginx
`http` context with `mime.types` loaded. Serve only a verified export's `out/`
at `/srv/minhsambakery/current/out`. Replace the private Backend host/port and
certificate placeholders. Do not use `minhsambakery.vn`, its public IP, or any
address that resolves back to this virtual host as the proxy upstream. The
example assumes a private HTTP listener; for an HTTPS upstream configure TLS
certificate verification and SNI to the actual upstream DNS name before use.

## Routing and security

- Landing, CMS and Next RSC payloads are served from exact export paths.
  Page HTML uses revalidation; fingerprinted Next files have a one-year cache
  with the immutable directive. A missing Next asset is not served the app shell.
- Versioned `/api/v1/` routes go upstream. Nginx preserves path, method, query,
  JSON body, Origin, Authorization and Backend status; it does not mint
  credentials, transform auth responses or implement auth. Phase 6.1 SPA
  auth sends no cookies and uses the existing bearer/JSON flow; preserve
  request credentials only in transit to the actual private Backend listener.
  Do not log Authorization, Cookie, refresh bodies, or response tokens.
  All non-v1 API paths return 404 without a frontend fallback.
  Review the deployed Backend's public endpoint inventory; internal/admin/docs
  operations must not be available under this exposed prefix. Use a stricter
  path allowlist if the Backend cannot isolate them.
- API responses are never cached by this proxy. The 16 MiB limit and 30-second
  timeouts are staging defaults; align with the verified upload contract and
  remember that multipart takes more space than the file itself. Do not enable
  automatic upstream retries for writes.
- Use backend-side Host and Origin validation for the approved HTTPS host.
  The template is an edge proxy: if an approved CDN precedes it, configure
  trusted real IP sources before relying on client IP. Do not trust arbitrary
  incoming forwarded headers. Define and test a product-specific CSP separately
  before enforcing it; Next scripts, fonts, images and external content may
  need explicit directives.
- No legacy redirects are active in this template. Add explicit mappings only
  after routing PoC acceptance; preserve query strings through redirects and
  use non-permanent redirects during review. Do not deploy a catch-all rewrite.

## Validate, deploy, roll back

1. Prepare a staged domain, private upstream and matching TLS keys. Run
   `nginx -t` against the rendered configuration.
2. Check direct and refresh navigation, path-qualified RSC and asset reads
   (missing asset → 404), and passed-through API errors. Validate authentication,
   permissions, upload limits and checkout using staging data only. A mock
   upstream does not verify real Backend bearer rotation, revocation or ACLs.
   Use [the SPA acceptance matrix](../../docs/static-export-backend-requirements.md#real-staging-acceptance-matrix-disposable-accounts-and-synthetic-orders)
   and release controls before staging or activation.
3. Deploy the versioned artifact only after approval. Retain the previous export
   and Nginx configuration. Make the current root switch atomic and use
   `nginx -t` before reloading any proxy changes. If frontend/API contract or
   asset checks fail, restore the prior export pointer and configuration as a
   compatible pair, test configuration, then reload. Never roll back database
   state blindly.

### Legacy deep links (optional rollout only)

The [routing PoC](../../docs/static-export-routing-poc.md) proved that rewriting HTML alone breaks App Router client navigation for unexported slugs. Use the optional `legacy-content-routes.conf.example` map only after the fixed shell pages exist at their configured paths. Include the map in the `http` context and enable its documented 302 in the TLS server. The map deliberately does not redirect assets or unknown paths; malformed/unsupported slugs fail closed in the target shell. Query keys are preserved, with trusted route identifiers placed first. Confirm all canonical URLs and old-link behavior before considering permanent redirects.

The example further allowlists the API families used by current frontend adapters and OpenAPI. The documented health route and unknown families stay private. Before deployment verify upstream has no internal endpoints under an allowed family; narrow the list to final deployed paths if necessary. This routing filter does not replace Backend authorization.

## Full application candidate

The branch now generates application `out/`. In staging, test with the actual output: `NGINX_BIN=nginx node scripts/verify-nginx-static.mjs`. This loopback test checks HTTPS syntax, the temporary legacy map, RSC/static files, protected-media forwarding, 401 and cache behaviour using a disposable upstream. It does not validate the real VPS or API.

The image namespace proxies only reads, suppresses cookies and applies a media
CSP sandbox; the Backend must enforce ACLs and separate public/private assets.
Never configure direct file access to private receipt/upload storage. The
enforced CSP supplies baseline object/framing/base/form restrictions, and the
strict script/style policy is **Report-Only**. The temporary SPA refresh token is
readable by same-origin scripts. Verify hydration, actual content, script/font/
image origins, and CSP violations on approved staging; do not present
Report-Only as enforced XSS protection. Preserve active-content sanitizers,
same-origin restrictions and media sandbox. If collecting CSP reports, use an
approved redacted process that does not capture credentials.
Enable legacy redirects only in reviewed staging and keep them temporary until
separately approved. See [the release runbook](../../docs/static-release-runbook.md)
for artifact separation, trusted digests, retained assets and rollback.
