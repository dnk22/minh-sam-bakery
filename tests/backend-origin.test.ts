import assert from "node:assert/strict";
import { test } from "node:test";

import { resolveBackendOrigin } from "../src/lib/api/backend-origin.ts";
import { BackendRequestError } from "../src/lib/api/errors.ts";

test("backend origin defaults to the current domain and preserves explicit environment ports", () => {
  assert.equal(resolveBackendOrigin(), "https://minhsambakery.vn");
  assert.equal(resolveBackendOrigin("   "), resolveBackendOrigin());
  assert.equal(resolveBackendOrigin(" https://API.example.com:8443/ "), "https://api.example.com:8443");
  assert.equal(resolveBackendOrigin("http://127.0.0.1:4173/"), "http://127.0.0.1:4173");
});

test("backend origin rejects unsafe or non-origin values without echoing configuration", () => {
  for (const value of [
    "/api/v1",
    "file:///tmp/",
    "https://user:example-secret@api.example.com/",
    "https://api.example.com/api/",
    "https://api.example.com/?key=example-secret",
    "https://api.example.com/#example-secret",
  ]) {
    assert.throws(
      () => resolveBackendOrigin(value),
      (error) => error instanceof BackendRequestError &&
        error.kind === "configuration" && !error.message.includes("example-secret"),
    );
  }
});
