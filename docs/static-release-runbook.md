# Static release controls and staging handoff

## Fixture is not a release

The automatic Static Export Readiness job builds and tests the full app with
loopback-only fixtures and publishes a **fixture** artifact. It may be used
locally with disposable data, not as a staging/production release. A normal
build with feature flags unset is also not evidence of real auth or checkout.
Neither the fixture workflow nor this runbook implies approval to deploy.

The separate **Static Release Candidate Gate** is fail-closed. It only checks
documented readiness before an exact-source candidate can build and generate a
checksummed inventory in temporary runner storage. It has no deploy or publish
step. No candidate bytes leave that runner before the exact-byte staging
attestation integration is reviewed and connected.
`deploy/static-release-gate.json` intentionally contains no origin or acceptance
records. The staging environment/reviewer settings and default-branch workflow
registration must be verified separately; no changes to either were made here.
Being able to run a local guard is not proof that the GitHub workflow is
dispatchable or its environment protected.

When the Backend and release owners provide an isolated HTTPS environment and
acceptance evidence:

1. Record actual FA-02–04, FA-06–09 and FA-10 results under the
   [Phase 6.1 SPA acceptance matrix](static-export-backend-requirements.md#real-staging-acceptance-matrix-disposable-accounts-and-synthetic-orders),
   the FA-05 SEO decision and approval in SHA-pinned Markdown. A reviewed
   `acceptedContract` records `sourceSha`, `stagingOrigin`, `evidence`,
   `authMode: "spa-bearer"` and `orderIdempotency` (`verified` or
   `owner-accepted-residual-risk`). Required `gates` are:
   `realSpaLoginRotationRecoveryAndRevocation`, `realRoleAndPrivateMedia`,
   `realUploadsAndSyntheticCheckout`, `realOriginAndCsrf`,
   `spaXssAndOwnerRiskAcceptance`, `seoDecision` and `backendAndOwnerApproval`.
   The risk acceptance covers JS-readable refresh tokens and the reviewed staging
   XSS/CSP mitigations, not just the decision to use SPA mode. Cookie-fixture
   history and a fixture smoke run cannot satisfy these properties.
2. Connect a reviewed exact-byte attestation flow before enabling publication.
   Only after the Backend acceptance gate passes, build the exact source with
   `NEXT_PUBLIC_CMS_AUTH_MODE=spa-bearer`, the explicitly approved same-origin
   HTTPS configuration and separately approved checkout mode. The staging
   environment must restrict branch, host, reviewers and access; the repo
   allowlist, environment host and runtime origin must agree. No secret goes in
   `NEXT_PUBLIC_*`. Record a manifest with commit, artifact kind, public config,
   count, bytes and every output hash; record a trusted manifest digest.
3. On approved staging HTTPS, point to those exact bytes, verify the serving
   release id and checksums, and run real smoke/regression with disposable
   identities and data, keeping the run and hashed manifest together. Must
   include real bearer auth/recovery/revocation, role changes, protected media
   and upload, selected-item checkout and rollback. Test the report-only CSP
   against the exact candidate; it observes but does not block scripts.
   Do not regenerate after testing.
4. Re-verify checksum against that evidence before uploading that **same**
   candidate with a release-specific name and longer approved retention (for
   example 30 days). The fixture artifact must never fill this role. Production
   activation, stable URL changes, permanent redirects and new credentials
   require separate approvals. No automatic deployment.

## Source and artifact checks

Run `node scripts/check-static-secrets.mjs --source` on the checked-out tracked
source and `node scripts/check-static-secrets.mjs --artifact PATH` on the exact
unpacked package before upload. Suspect files print a rule and location, not the
value. Scan text including generated bundles/maps; binary bodies aren't decoded
and this pattern scan is not a general DLP guarantee. Investigate and rotate
suspected real credentials before any artifact is shared. Do not upload raw
audit output, dump environment values, add ignore patterns for a real secret,
or log private user data.

`node scripts/check-dependency-advisories.mjs` checks production and dev
dependencies on the pinned lockfile. Missing/invalid registry reports and
known high or critical vulnerabilities block publication; medium and lower
advisories are printed as review items, not silently ignored. Before staging
approval, record unresolved advisories with affected version, exposure,
owner and remediation date. There is no configured ignore list. If an
exception is genuinely needed, security/PO must agree to a separate, visible,
time-limited policy decision rather than turn audit errors into success.

## Atomic release rehearsal (local, no live state)

Run after a full fixture build:

```sh
NGINX_BIN=nginx node scripts/rehearse-static-release.mjs out
```

This does `nginx -t` and loopback HTTPS against two temporary copies of the
full export, simulates a bad manifest, switches the `current` symlink to a
distinguishable copy, restores the old one and verifies old/new JS bytes remain
available as applicable. This exercises the filesystem and actual Nginx, not
a production upstream or compatible live Backend.

## Reviewed staging procedure (no commands were run on staging/production)

1. Download the release approved for **this** isolated host and verify its
   archive checksum and separately trusted manifest digest against CI and
   reviewer evidence. Extract using a safe unzip tool into a fresh,
   access-restricted directory with no absolute/parent-traversal paths or
   symlink entries. Use least-privileged deployments and a single trusted
   artifact writer; unprivileged Nginx workers need read/traverse only. Start
   with a dedicated root on one filesystem. Protect host configuration/TLS
   secrets outside the release and document the last known compatible
   Backend/Nginx versions.
2. Use the checked-in helper with the **trusted** digest, not one calculated
   from an untrusted download after the fact. An approved host operator
   supplies actual paths. These are examples for staging only:

   ```sh
   node scripts/static-release-pointer.mjs stage "$RELEASE_ROOT" "$CANDIDATE_SHA" "$CANDIDATE_MANIFEST_SHA256" "$EXTRACTED_ARTIFACT"
   nginx -t
   node scripts/static-release-pointer.mjs point "$RELEASE_ROOT" "$CANDIDATE_SHA" "$CANDIDATE_MANIFEST_SHA256"
   ```

   The helper verifies the exact inventory including HTML/RSC assets, stages
   an immutable named release, protects against concurrent local pointer
   writers and switches by same-filesystem rename. It does not choose a host,
   run Nginx, retry ambiguous failures, or install a new Backend or proxy
   configuration. Stage/point failures do not unlink the previous pointer.
   If a process is killed while holding `.release-lock`, confirm the process
   is gone before an approved operator removes that empty lock directory.
3. Set the Nginx top-level static root to `$RELEASE_ROOT/current/out` (literal
   absolute path in actual Nginx config) and add a **location-specific**
   `root /actual/RELEASE_ROOT/assets;` to `location /_next/static/` only.
   That retained store is populated before the pointer moves. Same-name
   different-byte assets fail closed; never overwrite a previously immutable
   URL. Do not retain or cache HTML, RSC, API, private media or upload content
   there. Preserve no-store on private/API and revalidate HTML/RSC; if
   `open_file_cache` is enabled in a local overlay, turn it off for the
   symlink-rooted files so a change isn't masked by cached path resolution.
4. Run the authenticated and public HTTPS smoke checks on staging, including
   direct legacy paths, new paths, assets, no-store/auth responses and an
   existing tab loaded before the switch. Set a reviewed compatibility and
   asset retention window based on caching/client lifetime; keep at least
   the previous compatible release and retained asset sets until rollback and
   older live tabs are safe. There is no automatic garbage collection.
   Do not store CI fixture articles or test credentials in the web root.
5. If smoke fails, point at the **previous compatible** release and verify
   its trusted digest:

   ```sh
   node scripts/static-release-pointer.mjs point "$RELEASE_ROOT" "$PREVIOUS_SHA" "$PREVIOUS_MANIFEST_SHA256"
   nginx -t
   ```

   If host config changed, restore the reviewed matching Nginx config,
   syntax-check it before any reload, and rerun smoke. Rollback of static files
   does not undo orders, Backend config or DB writes. The owner must confirm
   frontend/API compatibility before either activation or rollback. Validate
   the old release's independent auth bootstrap and require re-login when
   session format changes; do not read SPA refresh tokens in a legacy BFF
   flow or preserve them in migration/rollback scripts.
