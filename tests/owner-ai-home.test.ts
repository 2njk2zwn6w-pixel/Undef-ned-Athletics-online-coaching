import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const workspace=readFileSync("app/dashboard/v2/workspace.tsx","utf8");
const ai=readFileSync("app/dashboard/v2/owner-ai.tsx","utf8");

test("owner AI assistant mounts in the coach's home overview",()=>{
 const section=workspace.indexOf('aria-label={coach ? "Koç özeti"');
 const assistant=workspace.indexOf("{coach && <OwnerAiPanel/>}");
 const closing=workspace.indexOf('hidden={tab !== "overview"}',section);
 assert.ok(section>=0);
 assert.ok(assistant>closing);
 assert.ok(assistant<workspace.indexOf('hidden={tab !== "athletes"}'));
 assert.match(ai,/if\(!authorized\)return null/);
});
