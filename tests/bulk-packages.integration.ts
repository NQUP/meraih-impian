import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {PrismaClient} from "@prisma/client";
import {executeBulkPackages,previewBulkPackages,BulkPackageError} from "../lib/bulk-packages";

// Run only on an isolated migrated DB. The fixture is deleted in dependency order.
test("bulk preview, draft, publish, duplicate prevention, authorization and stale preview", {skip:process.env.RUN_DB_INTEGRATION!=="1"},async()=>{
 const db=new PrismaClient(),tag=randomUUID().slice(0,8);
 const admin=await db.user.create({data:{email:tag+"-admin@example.test",name:"Bulk fixture",role:"ADMIN",passwordHash:"fixture"}});
 const teacher=await db.user.create({data:{email:tag+"-teacher@example.test",name:"Bulk fixture",role:"TEACHER",passwordHash:"fixture"}});
 const level=await db.educationLevel.create({data:{name:"T"+tag,description:"Test fixture",sortOrder:999}});
 try {
  const subject=await db.subject.create({data:{name:"Matematika",educationLevelId:level.id}});
  const topic=await db.topic.create({data:{subjectId:subject.id,name:"Pecahan"}});
  const otherTopic=await db.topic.create({data:{subjectId:subject.id,name:"Geometri"}});
  const questions=[];
  for(let i=0;i<17;i++)questions.push(await db.question.create({data:{code:tag+"-"+String(i).padStart(2,"0"),educationLevelId:level.id,subjectId:subject.id,topicId:i===16?otherTopic.id:topic.id,content:"Soal "+i,correctAnswer:"A",status:i===12?"REVIEW":"PUBLISHED",questionType:"SINGLE_CHOICE",options:{create:[{label:"A",content:"Benar",isCorrect:true,sortOrder:1},{label:"B",content:"Salah",sortOrder:2}]}}}));
  const ids=questions.map(q=>q.id);
  const quiz=(i:number,type:"PRACTICE"|"TRYOUT",status:"DRAFT"|"PUBLISHED",generatedPractice=false)=>db.quiz.create({data:{subjectId:subject.id,topicId:topic.id,title:"Fixture "+i,slug:tag+"-"+i,type,status,generatedPractice,quizQuestions:{create:{questionId:ids[i],sortOrder:1}}}});
  await quiz(13,"TRYOUT","PUBLISHED");
  await quiz(14,"PRACTICE","PUBLISHED");
  await quiz(15,"PRACTICE","PUBLISHED",true);
  await quiz(11,"PRACTICE","DRAFT");
  const options={level:level.id,size:5};
  let preview=await previewBulkPackages(db,options);
  assert.equal(preview.total,13); // 11 ordinary + the random-practice question + other topic
  assert.deepEqual(preview.rows.filter(p=>p.kind==="new").map(p=>p.questions.length).sort((a,b)=>a-b),[1,2,5,5]);
  const plan=preview.rows.filter(p=>p.kind==="new");assert.ok(plan.every(p=>p.questions.every(q=>![ids[11],ids[12],ids[13],ids[14]].includes(q.id))));
  const make={options,keys:plan.map(p=>p.key),status:"DRAFT"};
  await assert.rejects(executeBulkPackages(db,teacher.id,make),BulkPackageError);
  const first=await executeBulkPackages(db,admin.id,{...make,keys:[plan[1].key]});assert.equal(first.created,1);
  await assert.rejects(executeBulkPackages(db,admin.id,make),BulkPackageError);
  preview=await previewBulkPackages(db,options);
  const second=await executeBulkPackages(db,admin.id,{options,keys:preview.rows.filter(r=>r.kind==="new").map(r=>r.key),status:"DRAFT"});assert.equal(second.created,3);
  preview=await previewBulkPackages(db,options);assert.equal(preview.total,0);assert.equal(preview.rows.length,5);
  const old=preview.rows[0];await db.question.update({where:{id:old.questions[0].id},data:{content:"Changed example"}});
  await assert.rejects(executeBulkPackages(db,admin.id,{options,keys:[old.key],status:"PUBLISHED"}),BulkPackageError);
  preview=await previewBulkPackages(db,options);
  const result=await executeBulkPackages(db,admin.id,{options,keys:preview.rows.map(p=>p.key),status:"PUBLISHED"});
  assert.equal(result.published,5);assert.equal(result.created,0);
  const final=await previewBulkPackages(db,options);assert.equal(final.total,0);assert.equal(final.rows.length,0);
  const created=await db.quiz.findMany({where:{subjectId:subject.id,slug:{startsWith:"latihan-massal-"}},include:{quizQuestions:true}});
  assert.equal(created.length,4);assert.equal(new Set(created.map(p=>p.title)).size,4);assert.ok(created.every(p=>p.status==="PUBLISHED"&&!p.premium&&!p.generatedPractice));
  assert.equal(new Set(created.flatMap(p=>p.quizQuestions.map(q=>q.questionId))).size,13);
 }finally{
  const subjects=await db.subject.findMany({where:{educationLevelId:level.id},select:{id:true}});
  await db.quiz.deleteMany({where:{subjectId:{in:subjects.map(s=>s.id)}}});
  await db.question.deleteMany({where:{educationLevelId:level.id}});
  await db.educationLevel.delete({where:{id:level.id}});
  await db.auditLog.deleteMany({where:{actorId:{in:[admin.id,teacher.id]}}});
  await db.user.deleteMany({where:{id:{in:[admin.id,teacher.id]}}});
  await db.$disconnect();
 }
});
