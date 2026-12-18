# Isolated Next static routing verification

Run from this directory (Linux x86-64, Node 24 tested):

```sh
npm ci
NEXT_TELEMETRY_DISABLED=1 npm run build
npm test
```

This fixture has its own lockfile for an isolated Next 16.4.6 and headless Chromium test. It does **not** install or change dependencies in the main application. Browser test starts the read-only static fixture server on an ephemeral loopback port and stops it afterward; no production network access, sessions, or mutations. No fixture server is a deployment deliverable. Do not track generated `.next/`, `out/`, `node_modules/`, or any local logs/caches. Manual local preview: `npm run serve`, then open localhost:4176.
