import {test} from "node:test";
import assert from "node:assert/strict";
import {bulkFilterFromParams,bulkRequestSchema,bulkReturnPath,eligibleQuestionWhere,mergeVisibleVersions,versionedQuestionWhere,MAX_BULK_QUESTIONS} from "../lib/question-bulk";
const id="293e4567-e89b-42d3-a456-426614174000",teacher="393e4567-e89b-42d3-a456-426614174000";
const v="2026-12-30T00:00:00.000Z";
const filter=bulkFilterFromParams({q:" MI-MIX ",topic:id,subject:"bad",status:"PUBLISHED"});
test("bulk filter trims search and keeps only valid filter values",()=>{
 assert.deepEqual(filter,{q:"MI-MIX",topic:id,subject:"",status:"PUBLISHED"});
 assert.deepEqual(eligibleQuestionWhere("teacher",filter,teacher),{AND:[{createdById:teacher,status:"PUBLISHED",OR:[{code:{contains:"MI-MIX",mode:"insensitive"}},{content:{contains:"MI-MIX",mode:"insensitive"}}]},{status:"DRAFT"}]});
 const where=versionedQuestionWhere("admin",filter,teacher,[[id,v]]);
 assert.deepEqual(where.AND,[{status:"PUBLISHED",topicId:id,OR:[{code:{contains:"MI-MIX",mode:"insensitive"}},{content:{contains:"MI-MIX",mode:"insensitive"}}]},{OR:[{id,updatedAt:new Date(v)}]}]);
});
test("bulk actions restrict role, valid snapshots and revision notes",()=>{
 const base={scope:"admin",filter,action:"publish",entries:[[id,v]]};
 assert.ok(bulkRequestSchema.safeParse(base).success);
 assert.equal(bulkRequestSchema.safeParse({...base,scope:"teacher"}).success,true);
 assert.equal(bulkRequestSchema.safeParse({...base,scope:"teacher",action:"revision",note:"Perbaiki opsi."}).success,false);
 assert.equal(bulkRequestSchema.safeParse({...base,entries:[[id,v],[id,v]]}).success,false);
 assert.equal(bulkRequestSchema.safeParse({...base,entries:[[id,"not-a-date"]]}).success,false);
 assert.equal(bulkRequestSchema.safeParse({...base,action:"revision",note:"abc"}).success,false);
 assert.ok(bulkRequestSchema.safeParse({...base,action:"revision",note:"Perbaiki opsi."}).success);
 assert.equal(bulkRequestSchema.safeParse({...base,entries:Array.from({length:MAX_BULK_QUESTIONS+1},()=>[id,v])}).success,false);
});
test("select all preserves displayed version and does not add missing rows",()=>{
 const latest="2026-12-30T01:00:00.000Z";
 assert.deepEqual(mergeVisibleVersions([[id,latest]],[[id,v],[teacher,v]]),[[id,v]]);
 assert.match(bulkReturnPath("admin",filter,"2 soal diterbitkan."),/^\/admin\/review\?q=MI-MIX&topic=/);
 assert.match(bulkReturnPath("teacher",filter,"Selesai"),/^\/guru\/soal\?q=MI-MIX&status=PUBLISHED&message=Selesai$/);
});
