# Static deployment (feature candidate)

The build exports `out/`; there is no Next.js runtime on the host. Do not deploy this branch to production as part of validation.

## Build and preview

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm verify:static
pnpm start   # loopback-only plain static HTTP; no API proxy
```

Node 24 is for building only. `pnpm build:offline` cleans both build directories and checks zero Backend requests against an unavailable fixture. Google fonts may still require network access at build time. Do not publish the output of that probe: the test substitutes the public API base with a temporary address. CI stages and verifies the ordinary fixture-safe build before the offline probe.

## Nginx and release controls

1. Review [the Nginx example](../../deploy/nginx/README.md). Use a versioned static directory, keep `out/` intact and verify its manifest. Point the static root at the new directory on **staging** only. Set a distinct approved upstream private listener, confirm host, HTTPS and proxy routing, and run `nginx -t`. Never point upstream back at the public domain.
2. Keep HTML/RSC short-lived, hashed assets immutable and auth/API/private media uncached. No catch-all rewrite to `index.html`. With all new shells deployed, enable the legacy map's temporary 302s and verify that URL-encoded identity and supported query values survive the redirect.
3. The CI artifact permits CMS and order mutations only on loopback with the disposable test proxy. To activate a real server, rebuild with `NEXT_PUBLIC_CMS_AUTH_MODE=spa-bearer`, `NEXT_PUBLIC_STATIC_CHECKOUT=verified-backend` and `NEXT_PUBLIC_STATIC_APPROVED_ORIGIN` pinned to the accepted HTTPS origin **only after** the [Backend staging gates](../static-export-backend-requirements.md) and separate approval. These public flags never grant authority or substitute for server-side validation.
4. Check real account session recovery, roles, protected media, upload and checkout on staging with synthetic data. Approve the SEO changes before production.
5. Roll back by reverting the static release root/legacy routing together; retain the prior working Next release until Backend compatibility is proven. Do not rewrite migration history or roll back Backend data as part of an ordinary frontend rollback.

See [release rehearsal and go/no-go handoff](../static-release-runbook.md) for independent manifest verification, atomic switching and old asset retention. The branch CI only uploads a clearly labeled fixture artifact; it does not build an approved release candidate.

Vercel or Cloudflare Pages can host plain static output in principle but this candidate was not deployed there. The real session and checkout target is **same-origin HTTPS through Nginx**, with browser-owned Bearer/JSON sessions, never cookie credentials. A static CDN by itself is insufficient for that Backend contract.
