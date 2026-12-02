import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const confirmation = readFileSync("app/auth/confirm/route.ts", "utf8");
const callback = readFileSync("app/auth/callback/route.ts", "utf8");
const login = readFileSync("app/login/page.tsx", "utf8");

test("email token hash is verified server-side before redirecting to dashboard", () => {
  assert.match(confirmation, /auth\.verifyOtp\(/);
  assert.match(confirmation, /token_hash:\s*tokenHash/);
  assert.match(confirmation, /\["email", "signup"\]/);
  assert.match(confirmation, /if \(!tokenHash/);
  assert.match(confirmation, /new URL\("\/dashboard", url\.origin\)/);
});

test("auth callback retains PKCE code exchange for existing email templates", () => {
  assert.match(callback, /auth\.exchangeCodeForSession\(code\)/);
  assert.match(callback, /confirmation=failed/);
});

test("signup provides email redirect and resend with visible errors", () => {
  assert.match(login, /auth\.signUp\(/);
  assert.match(login, /emailRedirectTo:/);
  assert.match(login, /auth\.resend\(/);
  assert.match(login, /confirmation/);
  assert.match(login, /Doğrulama e-postasını tekrar gönder/);
});
