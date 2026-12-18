import assert from "node:assert/strict";
import { test } from "node:test";
import { buildStaticContentRoute, parseStaticContentRoute } from "../src/shared/routing/static-content-routes.ts";

test("query shells accept newly created identifiers without a generated slug list", () => {
  const href = buildStaticContentRoute("product", "bánh-mới", {
    category: "bánh-ngọt", query: new URLSearchParams("page=2&category=bad&slug=old&tag=ve&tag=nam"),
  });
  const url = new URL(href, "https://bakery.example.test");
  assert.equal(url.pathname, "/danh-muc/san-pham/");
  assert.equal(url.searchParams.get("page"), "2");
  assert.deepEqual(url.searchParams.getAll("tag"), ["ve", "nam"]);
  assert.deepEqual(parseStaticContentRoute("product", url.searchParams), { id: "bánh-mới", category: "bánh-ngọt" });
  assert.equal(buildStaticContentRoute("themePreview", "123"), "/theme-preview/?id=123");
  assert.equal(buildStaticContentRoute("cmsPost", "post-123"), "/cms/posts/chi-tiet/?id=post-123");
});

test("bad URL encoding, path separators, traversal and missing product parents are invalid", () => {
  for (const id of ["/out", "..", "%2F", "bad\\slug", "two words", "\u0000", "x".repeat(161)]) {
    assert.throws(() => buildStaticContentRoute("article", id), /Invalid/);
  }
  assert.equal(parseStaticContentRoute("article", new URLSearchParams("slug=bad%2Fvalue")), null);
  assert.equal(parseStaticContentRoute("product", new URLSearchParams("slug=banh-moi")), null);
});
