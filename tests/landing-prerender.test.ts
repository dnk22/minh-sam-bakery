import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(path, "utf8");
const root = "src/app/(landing)/";

test("static Landing layout preserves the visible shell and defers business data to browser queries", () => {
  const layout = read(root + "layout.tsx");
  const runtime = read("src/landing/components/runtime/landing-shell.tsx");
  assert.doesNotMatch(layout + runtime, /await connection\(|next\/headers|server-only/);
  assert.match(layout, /LandingQueries/);
  assert.match(runtime, /queryFn:.*getCatalogCategories\(signal\)/);
  assert.match(runtime, /queryFn:[^]*publicApi/);
  assert.match(runtime, /active.data \?\? classic/);
});

test("Landing identifiers use fixed, suspense-backed files, not dynamic segments", () => {
  for (const path of ["danh-muc/chi-tiet", "danh-muc/san-pham", "tin-tuc/chi-tiet"]) {
    const source = read(root + path + "/page.tsx");
    assert.match(source, /parseStaticContentRoute/);
    assert.match(source, /useSearchParams/);
    assert.match(source, /<Suspense/);
    assert.doesNotMatch(source, /generateMetadata|connection\(|generateStaticParams/);
  }
});

test("browser runtime distinguishes network outage, missing content, empty results and retries", () => {
  const runtime = read("src/landing/components/runtime/content-runtime.tsx");
  assert.match(runtime, /result.isPending/);
  assert.match(runtime, /result.isError[^]*result.refetch/);
  assert.match(read(root + "danh-muc/page.tsx"), /Chưa có danh mục sản phẩm/);
  assert.match(read(root + "danh-muc/san-pham/page.tsx"), /error.status === 404/);
  assert.match(read(root + "tin-tuc/chi-tiet/page.tsx"), /article.status !== "PUBLISHED"/);
});

test("static build excludes request-time routes and CI proves zero Backend calls after cleaning", () => {
  assert.equal(existsSync("src/app/api"), false);
  assert.equal(existsSync("src/proxy.ts"), false);
  const next = read("next.config.ts");
  assert.match(next, /output: "export"/);
  assert.match(next, /trailingSlash: true/);
  assert.doesNotMatch(next, /cacheComponents|partialPrefetching|async headers/);
  const ci = read(".github/workflows/static-export-readiness.yml");
  assert.match(ci, /pnpm build:offline/);
  const script = read("scripts/verify-backend-offline-build.mjs");
  assert.match(script, /response.writeHead\(503/);
  assert.match(script, /\["\.next", "out"\]\.map/);
  assert.match(script, /NEXT_PUBLIC_BACKEND_BASE_URL: backendOrigin/);
  assert.match(script, /if \(backendRequests.length\)/);
});
