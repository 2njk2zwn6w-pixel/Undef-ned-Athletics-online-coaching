import assert from "node:assert/strict";
import test from "node:test";
import { checkedVideoRange, privateExerciseMediaPath, privateMediaResponse } from "../lib/coaching/private-exercise-media";

test("only granted exact app guide IDs resolve; coach images retain precedence",()=>{
  assert.equal(privateExerciseMediaPath("push-up",["push-up"],false),"/api/private-exercise-media/push-up");
  assert.equal(privateExerciseMediaPath("chest-dips",["chest-dips"],false),"/api/private-exercise-media/chest-dips");
  assert.equal(privateExerciseMediaPath("push-up",["push-up"],true),undefined);
  assert.equal(privateExerciseMediaPath("push-up",["chest-dips"],false),undefined);
  for (const id of ["EX-0022","0662","EX-0040","0251","dip","triceps-dips","assisted-chest-dips"]) {
    assert.equal(privateExerciseMediaPath(id,["push-up","chest-dips"],false),undefined);
  }
});

test("accepts normal media seek shapes and rejects multipart/malformed values",()=>{
  for (const range of ["bytes=0-","bytes=160-259","bytes=-100"]) assert.equal(checkedVideoRange(range),range);
  for (const range of ["bytes=", "bytes=0-10,15-20","items=1-2","bytes=-",null]) assert.equal(checkedVideoRange(range),null);
});

const bytes = new Uint8Array([1, 2, 3]);
const seekHeaders = {"Content-Type":"video/mp4","Content-Range":"bytes 16-18/80","Content-Length":"3","Cache-Control":"public, max-age=300","Set-Cookie":"unsafe-preview-cookie"};

test("streams an authenticated mocked 206 range with private cache and no forwarded cookie",async()=>{
  const response=privateMediaResponse(new Response(bytes,{status:206,headers:seekHeaders}),"bytes=16-18");
  assert.equal(response.status,206);
  assert.equal(response.headers.get("content-range"),"bytes 16-18/80");
  assert.equal(response.headers.get("accept-ranges"),"bytes");
  assert.equal(response.headers.get("cache-control"),"private, no-store");
  assert.equal(response.headers.get("set-cookie"),null);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()),bytes);
});

test("allows initial complete media and passes valid unsatisfiable range metadata",async()=>{
  const whole=privateMediaResponse(new Response(bytes,{status:200,headers:{"Content-Type":"video/mp4"}}),null);
  assert.equal(whole.status,200);
  assert.deepEqual(new Uint8Array(await whole.arrayBuffer()),bytes);
  const badRange=privateMediaResponse(new Response(null,{status:416,headers:{"Content-Range":"bytes */80"}}),"bytes=500-600");
  assert.equal(badRange.status,416);
  assert.equal(badRange.headers.get("content-range"),"bytes */80");
  assert.equal(badRange.headers.get("cache-control"),"private, no-store");
});

test("fails closed for mocked access refusals, fallback whole response on seek and wrong format",()=>{
  const denied=privateMediaResponse(new Response("no",{status:403}),null);
  assert.equal(denied.status,404);assert.equal(denied.body,null);
  assert.equal(privateMediaResponse(new Response(bytes,{status:200,headers:seekHeaders}),"bytes=16-18").status,502);
  assert.equal(privateMediaResponse(new Response(bytes,{status:206,headers:{"Content-Type":"video/mp4"}}),"bytes=16-18").status,502);
  assert.equal(privateMediaResponse(new Response("<!doctype html>",{status:200,headers:{"Content-Type":"text/html"}}),null).status,502);
});
