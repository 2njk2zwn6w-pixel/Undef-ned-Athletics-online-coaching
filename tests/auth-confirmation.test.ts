import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const confirmation = readFileSync("app/auth/confirm/route.ts", "utf8");
const callback = readFileSync("app/auth/callback/route.ts", "utf8");
const login = readFileSync("app/login/page.tsx", "utf8");

test("email token hash is verified server-side before redirecting to dashboard", () => {
  assert.match(confirmation, /auth\.verifyOtp\(/);
  assert.match(confirmation, /token_hash:\s*tokenHash/);
  assert.match(confirmation, /\["email", "signup", "recovery"\]/);
  assert.match(confirmation, /if \(!tokenHash/);
  assert.match(confirmation, /type === "recovery" \? "\/reset-password" : "\/dashboard"/);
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

test("password reset email and route are wired without account enumeration", () => {
  const forgot = readFileSync("app/forgot-password/page.tsx", "utf8");
  const reset = readFileSync("app/reset-password/page.tsx", "utf8");
  assert.match(forgot, /auth\.resetPasswordForEmail\(/);
  assert.match(forgot, /\/auth\/callback\?next=\/reset-password/);
  assert.match(forgot, /Bu adres sistemde kayıtlıysa/);
  assert.match(reset, /auth\.getUser\(/);
  assert.match(reset, /auth\.updateUser\(\{password\}\)/);
  assert.match(reset, /password!==confirmation/);
  assert.match(reset, /auth\.signOut\(/);
  assert.match(login, /Şifremi unuttum/);
});

test("recovery code callback routes only to a fixed internal page", () => {
  const currentCallback = readFileSync("app/auth/callback/route.ts", "utf8");
  assert.match(currentCallback, /recovery \? "\/reset-password" : "\/dashboard"/);
  assert.match(currentCallback, /url\.searchParams\.get\("next"\) === "\/reset-password"/);
});

test("resend confirmation never promises email delivery", () => {
  assert.match(login, /gönderim isteği kabul edildi/);
  assert.match(login, /confirmationPending/);
  assert.doesNotMatch(login, /Doğrulama e-postası yeniden gönderildi\./);
});
