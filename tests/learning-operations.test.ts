import {test} from "node:test";
import assert from "node:assert/strict";
import {parseUserImport,userImportHeaders} from "../lib/user-import";
import {outstandingMistakes,topicPerformance,releasedAttempt} from "../lib/learning-analytics";
import {captureQuestionDraft,readQuestionDraft,draftKey} from "../lib/question-draft";
import {sessionDeviceLabel} from "../lib/session-device";
import {expandedLessons} from "../prisma/content/expanded-learning";
import {starterLessons} from "../prisma/content/starter-learning";

test("import normalizes email and rejects duplicate and unauthorized accounts",()=>{
 const header=[...userImportHeaders.users], row=["Siswa Satu","SISWA@EXAMPLE.TEST","STUDENT","Strong-123456","SD","Kelas 4"];
 assert.equal(parseUserImport("users",[header,row])[0].email,"siswa@example.test");
 assert.throws(()=>parseUserImport("users",[header,row,row]),/duplikat/);
 assert.throws(()=>parseUserImport("users",[header,row,["Siswa Dua","dua@example.test",...row.slice(2)]]),/kata sandi/);
 assert.throws(()=>parseUserImport("users",[header,[...row.slice(0,2),"ADMIN",...row.slice(3)]]),/role/);
 assert.throws(()=>parseUserImport("users",[header,["Guru","guru@example.test","TEACHER","Strong-123456","SD","Kelas 4"]]),/hanya untuk siswa/);
});
test("assignment imports validate identity and required columns",()=>{
 assert.equal(parseUserImport("assignments",[[...userImportHeaders.assignments],["GURU@example.test","siswa@example.test"]])[0].teacherEmail,"guru@example.test");
 assert.throws(()=>parseUserImport("curriculum",[[...userImportHeaders.curriculum],["guru@example.test","","","Matematika"]]),/jenjang/);
});
test("remedial only includes latest unanswered or incorrect answers",()=>{
 assert.deepEqual(outstandingMistakes([{questionId:"a",isCorrect:true},{questionId:"b",isCorrect:null},{questionId:"a",isCorrect:false},{questionId:"c",isCorrect:false},{questionId:"b",isCorrect:true}]).map(a=>a.questionId),["b","c"]);
});
test("topic analytics groups by subject and topic",()=>{
 const q={subjectId:"s",topicId:"t",subject:{name:"Matematika"},topic:{name:"Pecahan"}};
 const rows=topicPerformance([{questionId:"1",isCorrect:true,question:q},{questionId:"2",isCorrect:false,question:q},{questionId:"3",isCorrect:null,question:{...q,topicId:null,topic:null}}]);
 assert.equal(rows[0].accuracy,0);assert.equal(rows[1].accuracy,50);
 const now=new Date();assert.deepEqual(releasedAttempt(now),{status:"COMPLETED",OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:now}}}]});
});
test("local drafts are scoped, expire and do not collect unknown fields",()=>{
 const f=new FormData();f.append("content","Soal \\(x^2\\)");f.append("password","secret");f.append("image",new Blob(["test"]),"file.png");
 const draft=captureQuestionDraft(f);assert.deepEqual(draft,{content:"Soal \\(x^2\\)"});
 assert.notEqual(draftKey("ADMIN","one"),draftKey("TEACHER","one"));
 assert.notEqual(draftKey("ADMIN","one","id","old"),draftKey("ADMIN","one","id","new"));
 assert.deepEqual(readQuestionDraft(JSON.stringify({at:1000,data:{...draft,password:"secret"}}),2000),draft);
 assert.equal(readQuestionDraft(JSON.stringify({at:1000,data:draft}),1000+86400001),null);
});
test("device labels are descriptive rather than storing raw user agent",()=>{
 assert.equal(sessionDeviceLabel("Mozilla Windows Chrome/120 Edg/120"),"Edge · Windows");
 assert.equal(sessionDeviceLabel("Mozilla Android Chrome/120"),"Chrome · Android");
});
test("expanded learning drafts have unique keys and four distinct choices",()=>{
 const lessons=[...starterLessons,...expandedLessons];
 assert.equal(new Set(lessons.map(l=>l.key)).size,lessons.length);
 for(const l of expandedLessons){assert.equal(l.questions.length,4);for(const [prompt,answer,distractors,explanation] of l.questions){assert.ok(prompt&&explanation);assert.equal(new Set([answer,...distractors]).size,4);}}
});
