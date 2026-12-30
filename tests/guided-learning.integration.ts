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
