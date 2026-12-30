import {test} from "node:test";
import assert from "node:assert/strict";
import {groupPackageQuestions,packageOptionsSchema} from "../lib/bulk-packages";

const base={subjectId:"subject",topicId:"topic",semester:1,curriculum:"Merdeka",subject:{name:"Matematika",educationLevel:{name:"SD"},class:{name:"Kelas 4"}},topic:{name:"Pecahan",subjectId:"subject"},updatedAt:new Date("2026-01-01")};
const rows=Array.from({length:12},(_,i)=>({...base,id:"q"+i,code:"Q"+i}));
test("bulk package groups topics and curriculum, retains remainder and numbers after existing packages",()=>{
 const plan=groupPackageQuestions([...rows,{...base,id:"different",code:"different",semester:2}],5,new Map([[JSON.stringify(["subject","topic"]),2]]));
 assert.deepEqual(plan.map(p=>p.questions.length),[5,5,2,1]);
 assert.ok(plan[0].title.endsWith("Paket 3"));
 assert.ok(plan[3].title.endsWith("Paket 6"));
 assert.equal(plan[3].semester,2);
 assert.equal(new Set(plan.map(p=>p.slug)).size,4);
 assert.equal(new Set(plan.flatMap(p=>p.questions.map(q=>q.id))).size,13);
 assert.deepEqual(plan,groupPackageQuestions([...rows,{...base,id:"different",code:"different",semester:2}],5,new Map([[JSON.stringify(["subject","topic"]),2]])));
});
test("preview keys change if a question changes; malformed topic is ignored",()=>{
 const [a]=groupPackageQuestions(rows,20,new Map());
 const [b]=groupPackageQuestions([{...rows[0],updatedAt:new Date("2026-02-01")},...rows.slice(1)],20,new Map());
 assert.notEqual(a.key,b.key);
 assert.equal(a.slug,b.slug);
 assert.equal(groupPackageQuestions([{...rows[0],topic:{name:"Wrong",subjectId:"other"}}],20,new Map()).length,0);
});
test("bulk package controls reject invalid sizes and level ids",()=>{
 assert.deepEqual(packageOptionsSchema.parse({}),{level:"",size:20});
 assert.equal(packageOptionsSchema.safeParse({level:"",size:0}).success,false);
 assert.equal(packageOptionsSchema.safeParse({level:"not-a-uuid",size:5}).success,false);
});
