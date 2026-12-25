import test from "node:test";
import assert from "node:assert/strict";
import {canSubmitDeletionRequest,hasOpenDeletionRequest,deletionStatusLabel,DELETION_CONFIRMATION,type DeletionRequest} from "../lib/coaching/account-deletion-request";
const row=(status:DeletionRequest["status"]):DeletionRequest=>({id:"synthetic",status,requested_at:"2026-12-26T00:00:00Z"});
test("deletion requests require exact confirmation and a loaded current state",()=>{
 assert.equal(canSubmitDeletionRequest("ready",false,DELETION_CONFIRMATION,null),true);
 assert.equal(canSubmitDeletionRequest("loading",false,DELETION_CONFIRMATION,null),false);
 assert.equal(canSubmitDeletionRequest("error",false,DELETION_CONFIRMATION,null),false);
 assert.equal(canSubmitDeletionRequest("ready",true,DELETION_CONFIRMATION,null),false);
 assert.equal(canSubmitDeletionRequest("ready",false,"hesabımı sil",null),false);
});
test("pending or processing request prevents duplicate submission",()=>{
 for(const status of ["pending","processing"] as const){
  assert.equal(hasOpenDeletionRequest(row(status)),true);
  assert.equal(canSubmitDeletionRequest("ready",false,DELETION_CONFIRMATION,row(status)),false);
 }
});
test("resolved request may be followed by a new explicitly confirmed request",()=>{
 for(const status of ["completed","declined"] as const){
  assert.equal(hasOpenDeletionRequest(row(status)),false);
  assert.equal(canSubmitDeletionRequest("ready",false,DELETION_CONFIRMATION,row(status)),true);
 }
 assert.equal(deletionStatusLabel("pending"),"Bekliyor");
 assert.equal(deletionStatusLabel("processing"),"İşleniyor");
 assert.equal(deletionStatusLabel("completed"),"Tamamlandı");
 assert.equal(deletionStatusLabel("declined"),"Reddedildi");
});
