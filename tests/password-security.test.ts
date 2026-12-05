import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assessPassword } from "../lib/coaching/password-security";

test("short or predictable passwords are rejected before new registration", () => {
  for (const password of ["", "Password1!", "abcdefghijk!", "ABCDEFGHIJK1!", "abcdefghijk1", "Abcdefghijk!", "Abcd efghij1!"]) {
    assert.equal(assessPassword(password).valid, false, password);
  }
});

test("a strong password satisfies the client-side guidance", () => {
  assert.deepEqual(assessPassword("LongUnique#Key2026"), { valid: true, message: "" });
});

test("registration and password recovery share strong password validation", () => {
  const registration = readFileSync("app/login/page.tsx", "utf8");
  const reset = readFileSync("app/reset-password/page.tsx", "utf8");
  assert.match(registration, /assessPassword\(password\)/);
  assert.match(reset, /assessPassword\(password\)/);
  assert.match(registration, /minLength=\{signup \? 12 : 8\}/);
  assert.match(reset, /minLength=\{12\}/);
});
