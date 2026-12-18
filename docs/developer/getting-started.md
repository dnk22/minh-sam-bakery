# Getting started

Use Git, Node 24, and pnpm 12.23.0 (see [package.json](../../package.json)). Use `feat/static-export` for this candidate; install without rewriting the lockfile.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The default browser APIs are relative `/api/v1/**`. Local development uses an approved reverse proxy in front of Next dev, or a public read-only Backend origin override in `.env.local` where CORS allows it. Do not rely on Next Route Handlers. SPA bearer sessions and real checkout are locked unless built explicitly with the appropriate mode; no default access to production. The optional public origin is not a secret.

For browser testing against disposable fixtures and no real Backend:

```sh
NEXT_PUBLIC_CMS_AUTH_MODE=spa-fixture NEXT_PUBLIC_STATIC_CHECKOUT=fixture pnpm build
pnpm verify:static
cd tests/fixtures/static-routing-poc
npm ci
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON full-app-browser.mjs
```

For static file inspection without a mock API use `pnpm start` at repository root (default loopback port 4173). For quality checks run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm validate:navigation`, `pnpm build`, `pnpm build:offline`, and `pnpm verify:static`. See [deployment](deployment.md) for Backend/CORS and staging boundaries.
