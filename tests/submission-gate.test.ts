import {test} from "node:test";
import assert from "node:assert/strict";
import {createSubmissionGate} from "../lib/submission-gate";

test("rapid submissions acquire the same gate only once until completion",()=>{
 const gate=createSubmissionGate();
 assert.equal(gate.acquire(),true);
 for(let i=0;i<20;i++)assert.equal(gate.acquire(),false);
 assert.equal(gate.isLocked(),true);
 gate.release();
 assert.equal(gate.isLocked(),false);
 assert.equal(gate.acquire(),true);
});

test("independent forms do not block one another",()=>{
 const first=createSubmissionGate(),second=createSubmissionGate();
 assert.equal(first.acquire(),true);
 assert.equal(second.acquire(),true);
 first.release();
 assert.equal(second.acquire(),false);
 assert.equal(first.acquire(),true);
});
