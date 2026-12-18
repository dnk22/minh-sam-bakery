import assert from "node:assert/strict";
import { test } from "node:test";
import { createBrowserApi } from "../src/lib/api/browser-client.ts";
import { fetchBrowserCategories } from "../src/landing/features/catalog/public-categories.client.ts";

function category(id: string, status: "VISIBLE" | "HIDDEN") {
  return { id, name: id, slug: id, status, sortOrder: 0, createdAt: "", updatedAt: "" };
}

test("browser categories share Backend pagination and exclude hidden content", async () => {
  const requests: string[] = [];
  const api = createBrowserApi({
    baseUrl: "",
    recoverSession: async () => null,
    fetchImpl: async (url, init) => {
      requests.push(String(url));
      assert.equal(init?.credentials, "omit");
      const page = Number(new URL(String(url), "https://shop.example.test").searchParams.get("page"));
      return Response.json({ code: 200, message: "fixture", data: {
        items: page === 1 ? [category("banh-moi", "VISIBLE")] : [category("banh-nhap", "HIDDEN")],
        pagination: { page, limit: 100, total: 2, totalPages: 2 },
      } });
    },
  });
  assert.deepEqual((await fetchBrowserCategories(api)).map(({ slug }) => slug), ["banh-moi"]);
  assert.deepEqual(requests, ["/api/v1/public/categories?page=1&limit=100", "/api/v1/public/categories?page=2&limit=100"]);
});

test("Backend outage is not represented as an empty category list", async () => {
  const api = createBrowserApi({
    baseUrl: "",
    recoverSession: async () => null,
    fetchImpl: async () => Response.json({ code: 503, message: "fixture unavailable", data: null }, { status: 503 }),
  });
  await assert.rejects(fetchBrowserCategories(api), { kind: "http", status: 503 });
});
