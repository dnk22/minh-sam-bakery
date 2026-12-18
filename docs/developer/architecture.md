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
| `src/cms/features/auth/session/static-session.ts` | Memory access bearer, per-tab sessionStorage refresh, single-flight rotation and sign-out fence |
| `src/shared/routing` | Canonical query-shell route builders |
| `src/article`, `src/theme` | Shared article and theme validation/renderers |
| `deploy/nginx` | Same-origin host and API policy |

CMS stores server state in TanStack Query; logout or a principal switch clears the cache. Browser permissions are presentation only; authorization belongs to the Backend. Public business data is queried after hydration and never used to generate pages at build. The static shell uses Classic until the active Landing theme resolves; the CMS retains its default Amber bootstrap. Checkout retains its session and ambiguous-submit guard; no automatic write replay.

Only sessionStorage may retain a refresh token, bound to a nonsecret origin session generation. Cookies, persistent localStorage, URLs and cross-tab events never carry a credential. A virgin tab has no session; duplicate tabs can start with a copied credential but do not receive later rotations. Explicit sign-in supersedes old local origin state, and logout clears the local generation before attempting one Backend revocation. Protected previews navigate in the same tab. If sessionStorage cannot retain the pair, CMS fails closed. JavaScript-readable storage increases the impact of XSS. See the [Backend handoff](../static-export-backend-requirements.md) and [completion roadmap](../static-export-completion-roadmap.md).
