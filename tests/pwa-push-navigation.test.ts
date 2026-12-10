import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const serviceWorker = readFileSync("public/sw.js", "utf8");
const workspace = readFileSync("app/dashboard/v2/workspace.tsx", "utf8");

test("push notification routes only allow real app dashboard tabs", () => {
  const tabs = ["overview","athletes","training","nutrition","formcheck","progress","game","messages","notifications","coaching","appointments","shop","profile"];
  const expression = serviceWorker.match(/\/\^((?:\\\/.+?))\$\//);
  assert.ok(expression, "push notification URL allowlist must exist");
  const allowed = new RegExp("^" + expression[1] + "$");
  for(const tab of tabs){
    assert.equal(allowed.test("/dashboard#" + tab),true, "Missing tab " + tab);
    assert.match(workspace, new RegExp('"' + tab + '"'));
  }
  for(const bad of ["/dashboard#billing","https://evil.example/dashboard#messages","/admin","/dashboard#messages?redirect=https://evil.example","//evil.example"]){
    assert.equal(allowed.test(bad),false, "Unexpected route allowed: " + bad);
  }
});

test("push click navigation remains same-origin", () => {
  assert.match(serviceWorker, /new URL\(event\.notification\.data\?\.url \|\|/);
  assert.match(serviceWorker, /new URL\(client\.url\)\.origin === self\.location\.origin/);
});
