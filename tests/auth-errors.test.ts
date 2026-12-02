import test from "node:test";
import assert from "node:assert/strict";
import { explainAuthError } from "../lib/coaching/auth-errors";

test("mail authorization failures tell admins to configure SMTP", () => {
  assert.match(explainAuthError({code:"email_address_not_authorized"}),/SMTP/);
  assert.match(explainAuthError({message:"Email address not authorized"}),/SMTP/);
});

test("rate limits and unconfirmed accounts have useful messages", () => {
  assert.match(explainAuthError({code:"over_email_send_rate_limit"}),/sınır/);
  assert.match(explainAuthError({code:"over_request_rate_limit"}),/sınır/);
  assert.match(explainAuthError({code:"email_not_confirmed"}),/doğrulanmamış/);
});

test("invalid credentials and empty error are handled safely", () => {
  assert.match(explainAuthError({code:"invalid_credentials"}),/şifre/);
  assert.match(explainAuthError(null),/İşlem tamamlanamadı/);
});
