import {test} from "node:test";
import assert from "node:assert/strict";
import {permitsSubject,curriculumContentWhere,curriculumSubjectWhere} from "../lib/teacher-curriculum";
import {questionCode} from "../lib/question-code";
test("cakupan guru terbatas tidak memberikan akses ke pelajaran lain",()=>{
 const scope={all:false,subjectIds:["mtk"]};
 assert.equal(permitsSubject(scope,"mtk"),true);
 assert.equal(permitsSubject(scope,"ipa"),false);
 assert.deepEqual(curriculumContentWhere(scope),{subjectId:{in:["mtk"]}});
 assert.deepEqual(curriculumSubjectWhere(scope),{id:{in:["mtk"]}});
 assert.equal(permitsSubject({all:false,subjectIds:[]},"mtk"),false);
});
test("akses penuh mencakup pelajaran baru dan kode otomatis stabil",()=>{
 assert.equal(permitsSubject({all:true,subjectIds:[]},"new-subject"),true);
 assert.deepEqual(curriculumContentWhere({all:true,subjectIds:[]}),{});
 assert.equal(questionCode("SD",BigInt(1)),"MI-SD-000001");
 assert.equal(questionCode("SMP",BigInt(1000001)),"MI-SMP-1000001");
});
