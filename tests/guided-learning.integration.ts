import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {PrismaClient} from "@prisma/client";

// Run only on an isolated migrated test database; the fixture transaction is rolled back.
test("database enforces group/recipient ownership and one attempt per task", {skip:process.env.RUN_DB_INTEGRATION!=="1"}, async()=>{
 const prisma=new PrismaClient(),rollback=new Error("rollback test fixture");
 try{
  await assert.rejects(prisma.$transaction(async tx=>{
   const tag=randomUUID(),make=(role:"TEACHER"|"STUDENT",n:number)=>tx.user.create({data:{email:tag+"-"+n+"@example.test",name:"Test fixture",passwordHash:"not-a-login-hash",role}});
   const [teacher,other,student]=await Promise.all([make("TEACHER",1),make("TEACHER",2),make("STUDENT",3)]);
   await tx.teacherAssignment.create({data:{teacherId:teacher.id,studentId:student.id}});
   const group=await tx.studyGroup.create({data:{teacherId:teacher.id,name:"Group fixture"}});
   const otherGroup=await tx.studyGroup.create({data:{teacherId:other.id,name:"Other group"}});
   await tx.studyGroupMember.create({data:{groupId:group.id,teacherId:teacher.id,studentId:student.id}});
   await tx.$executeRawUnsafe("SAVEPOINT group_owner");
   await assert.rejects(tx.studyGroupMember.create({data:{groupId:otherGroup.id,teacherId:teacher.id,studentId:student.id}}));
   await tx.$executeRawUnsafe("ROLLBACK TO SAVEPOINT group_owner");
   const subject=await tx.subject.findFirstOrThrow();
   const quiz=await tx.quiz.create({data:{title:"Fixture",slug:tag,subjectId:subject.id}});
   const t=await tx.learningTask.create({data:{title:"Fixture task",groupId:group.id,teacherId:teacher.id,quizId:quiz.id,dueAt:new Date(Date.now()+3600000),instructions:"",snapshot:{questions:[]},questionCount:0,recipients:{create:{assignment:{connect:{teacherId_studentId:{teacherId:teacher.id,studentId:student.id}}}}}}});
   const a=await tx.quizAttempt.create({data:{userId:student.id,quizId:quiz.id,taskId:t.id}});
   await tx.$executeRawUnsafe("SAVEPOINT duplicate_attempt");
   await assert.rejects(tx.quizAttempt.create({data:{userId:student.id,quizId:quiz.id,taskId:t.id}}));
   await tx.$executeRawUnsafe("ROLLBACK TO SAVEPOINT duplicate_attempt");
   // Ordinary practice remains independent.
   await tx.quizAttempt.create({data:{userId:student.id,quizId:quiz.id}});
   await tx.teacherAssignment.delete({where:{teacherId_studentId:{teacherId:teacher.id,studentId:student.id}}});
   assert.equal(await tx.studyGroupMember.count({where:{groupId:group.id}}),0);
   assert.equal(await tx.taskRecipient.count({where:{taskId:t.id}}),0);
   assert.equal((await tx.quizAttempt.findUniqueOrThrow({where:{id:a.id}})).taskId,t.id);
   throw rollback;
  },{timeout:20000}),e=>e===rollback);
 } finally {await prisma.$disconnect();}
});

test("database supports legacy and mixed questions; generator excludes unpublished and protected tryout questions",{skip:process.env.RUN_DB_INTEGRATION!=="1"},async()=>{
 const {randomPracticePool}=await import("../lib/random-practice");
 const prisma=new PrismaClient(),rollback=new Error("rollback fixture");
 try{
  await assert.rejects(prisma.$transaction(async tx=>{
   const subject=await tx.subject.findFirstOrThrow();
   const now=new Date("2026-12-30T00:00:00Z");
   const tag=randomUUID();
   const base={subjectId:subject.id,educationLevelId:subject.educationLevelId,classId:subject.classId,content:"Fixture test question",correctAnswer:"A",status:"PUBLISHED" as const};
   const legacy=await tx.question.create({data:{...base,code:tag+"-old"}});
   assert.equal(legacy.questionType,"SINGLE_CHOICE");
   const short=await tx.question.create({data:{...base,code:tag+"-short",questionType:"SHORT_ANSWER",correctAnswer:"a long answer greater than 10 characters"}});
   const draft=await tx.question.create({data:{...base,code:tag+"-draft",status:"DRAFT"}});
   const scheduled=await tx.quiz.create({data:{slug:tag,title:"Fixture tryout",subjectId:subject.id,type:"TRYOUT",status:"PUBLISHED",startsAt:new Date(now.getTime()+60000),endsAt:new Date(now.getTime()+3600000),quizQuestions:{create:{questionId:legacy.id,sortOrder:1}}}});
   const ids=[legacy.id,short.id,draft.id];
   const available=()=>tx.question.findMany({where:{...randomPracticePool(now),id:{in:ids}},select:{id:true}});
   assert.deepEqual((await available()).map(q=>q.id),[short.id]);
   await tx.quiz.update({where:{id:scheduled.id},data:{endsAt:null}});
   assert.deepEqual((await available()).map(q=>q.id),[short.id]);
   await tx.quiz.update({where:{id:scheduled.id},data:{startsAt:new Date(now.getTime()-3600000),endsAt:now}});
   assert.equal((await available()).length,2);
   const user=await tx.user.create({data:{name:"Fixture",email:tag+"@example.test",passwordHash:"fixture",role:"STUDENT"}});
   const attempt=await tx.quizAttempt.create({data:{quizId:scheduled.id,userId:user.id,answers:{create:{questionId:short.id,selectedLabel:"a long answer greater than 10 characters"}}},include:{answers:true}});
   assert.equal(attempt.answers[0].selectedLabel,short.correctAnswer);
   throw rollback;
  },{timeout:20000}),e=>e===rollback);
 }finally{await prisma.$disconnect();}
});
