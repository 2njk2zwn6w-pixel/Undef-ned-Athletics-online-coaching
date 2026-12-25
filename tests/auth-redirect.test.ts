import test from "node:test";
import assert from "node:assert/strict";
import { authRedirect } from "../lib/coaching/auth-redirect";

test("auth redirects are relative and never depend on an upstream proxy host", () => {
  for (const target of ["/login?confirmation=invalid", "/login?confirmation=failed", "/login?recovery=failed", "/reset-password", "/dashboard"] as const) {
    const response = authRedirect(target);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), target);
    assert.equal(new URL(response.headers.get("location")!, "https://staging.example").origin, "https://staging.example");
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  }
});
test("auth redirect rejects unexpected destinations at runtime", () => {
  for (const input of ["https://evil.example", "//evil.example", "/login?next=https://evil.example", "/dashboard#shop", "/\\evil.example"]) {
    assert.throws(() => authRedirect(input as never), /Invalid auth redirect/);
  }
});
