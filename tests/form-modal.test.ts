import test from "node:test";
import assert from "node:assert/strict";
import {formFingerprint} from "../lib/modal-result";
import {masterSchema,masterTab} from "../lib/master-data";

test("dirty form comparison detects changed values and checkbox membership, not action metadata",()=>{
 const initial=new FormData();initial.set("name","Kelas 7");initial.append("students","s1");initial.set("$ACTION_ID_old","");
 const current=new FormData();current.set("name","Kelas 7");current.append("students","s1");current.set("$ACTION_ID_new","");
 assert.equal(formFingerprint(initial),formFingerprint(current));
 current.append("students","s2");assert.notEqual(formFingerprint(initial),formFingerprint(current));
 current.delete("students");current.append("students","s1");current.set("name","Kelas 8");assert.notEqual(formFingerprint(initial),formFingerprint(current));
});

test("master forms reject malformed identifiers, invalid sort orders and overlong names",()=>{
 const id="4f6f4244-2707-4af0-90a6-05708b2a0950";
 for(const value of [
  {kind:"level",name:"",sortOrder:1},
  {kind:"level",name:"SD",sortOrder:1.2},
  {kind:"class",name:"Kelas 4",educationLevelId:"",sortOrder:1},
  {kind:"subject",name:"Matematika",educationLevelId:id,classId:"not-an-id"},
  {kind:"topic",name:"x".repeat(151),subjectId:id}
 ])assert.equal(masterSchema.safeParse(value).success,false);
 assert.equal(masterSchema.safeParse({kind:"subject",name:"Matematika",educationLevelId:id,classId:""}).success,true);
 assert.equal(masterTab("topic"),"topic");assert.equal(masterTab("other"),"level");
});
