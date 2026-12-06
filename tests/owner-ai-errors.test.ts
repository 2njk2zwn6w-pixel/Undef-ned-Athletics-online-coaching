import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const route=readFileSync("app/api/owner-ai/route.ts","utf8");

test("API errors are categorized without passing raw provider payload to client",()=>{
 assert.match(route,/function safeProviderError/);
 assert.match(route,/invalid_api_key/);
 assert.match(route,/insufficient_quota/);
 assert.match(route,/model_not_found/);
 assert.match(route,/response\.status===/);
 assert.match(route,/error:safeProviderError\(response\.status,details\)/);
 assert.doesNotMatch(route,/JSON\.stringify\(details\)/);
 assert.match(route,/Cache-Control":"no-store"/);
});
