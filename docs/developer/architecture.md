# Architecture and source map

```mermaid
flowchart LR
  B[Browser: Landing + CMS] --> N[Nginx HTTPS]
  N --> S[Exported HTML, RSC and assets]
  N --> A[Private Backend API and image upstream]
  A --> D[Database and storage]
```

| Location | Responsibility |
| --- | --- |
| `src/app/(landing)` | Fixed public pages and query shells; runtime data uses the Landing Query provider |
| `src/app/(cms)/cms` | Fixed CMS shells; client session gate and feature modules |
| `src/app/theme-preview` | Authenticated query shell, no public API for draft themes |
| `src/lib/api` | Shared browser transport, cancellation, error normalization and asset pointers |
| `src/cms/features/auth/session/static-session.ts` | Memory bearer, Backend-owned cookie recovery, single-flight retry and sign-out fence |
| `src/shared/routing` | Canonical query-shell route builders |
| `src/article`, `src/theme` | Shared article and theme validation/renderers |
| `deploy/nginx` | Same-origin host and API policy |

CMS stores server state in TanStack Query; logout or a principal switch clears the cache. Browser permissions are presentation only; authorization belongs to the Backend. Public business data is queried after hydration and never used to generate pages at build. The static shell uses Classic until the active Landing theme resolves; the CMS retains its default Amber bootstrap. Checkout retains its session and ambiguous-submit guard; no automatic write replay.

No refresh token is stored in Web Storage, or in any JS-readable cookie. The non-secret sign-out/scope marker coordinates tabs; if storage is unavailable, the sign-out fence is document-local and confirmed revocation is especially important. See the [Backend handoff](../static-export-backend-requirements.md) and [completion roadmap](../static-export-completion-roadmap.md).
