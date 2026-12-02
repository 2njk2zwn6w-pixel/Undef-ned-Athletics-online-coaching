import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const manifestSource = readFileSync(path.join(process.cwd(), "app/manifest.ts"), "utf8");
const icon = readFileSync(path.join(process.cwd(), "app/icon.svg"), "utf8");

test("PWA metadata provides a standalone Turkish dashboard entry", () => {
  assert.match(manifestSource, /start_url:\s*"\/dashboard"/);
  assert.match(manifestSource, /display:\s*"standalone"/);
  assert.match(manifestSource, /lang:\s*"tr"/);
  assert.match(manifestSource, /src:\s*"\/icon.svg"/);
});

test("installed application icon has safe vector dimensions and branded colors", () => {
  assert.match(icon, /^<svg\s/);
  assert.match(icon, /viewBox="0 0 512 512"/);
  assert.match(icon, /#090b10/i);
  assert.match(icon, /#e2c184/i);
  assert.ok(!/<script\b/i.test(icon), "icon must not execute scripts");
});
