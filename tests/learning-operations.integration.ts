import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {PrismaClient} from "@prisma/client";
import {deleteUnusedMaster,MasterInUse} from "../lib/master-delete";
import {sendTaskReminders} from "../lib/task-reminders";
test("master references are protected and task reminders are deduplicated", {skip:process.env.RUN_DB_INTEGRATION!=="1"}, async()=>{
 const db=new PrismaClient(),rollback=new Error("rollback fixture");
 try{await assert.rejects(db.$transaction(async tx=>{
  const tag=randomUUID(),now=new Date();
  const subject=await tx.subject.findFirstOrThrow();
  const topic=await tx.topic.create({data:{subjectId:subject.id,name:tag}});
  await tx.learningMaterial.create({data:{topicId:topic.id,title:"Fixture material",summary:"Fixture",content:"Fixture",example:"Fixture"}});
  await assert.rejects(deleteUnusedMaster(tx,"topic",topic.id),MasterInUse);
  await tx.learningMaterial.delete({where:{topicId:topic.id}});
  await deleteUnusedMaster(tx,"topic",topic.id);
  assert.equal(await tx.topic.count({where:{id:topic.id}}),0);
  const teacher=await tx.user.create({data:{name:"Fixture teacher",email:tag+"-g@example.test",passwordHash:"fixture",role:"TEACHER"}});
  const student=await tx.user.create({data:{name:"Fixture student",email:tag+"-s@example.test",passwordHash:"fixture",role:"STUDENT"}});
  await tx.teacherAssignment.create({data:{teacherId:teacher.id,studentId:student.id}});
  const group=await tx.studyGroup.create({data:{teacherId:teacher.id,name:"Fixture group"}});
  const quiz=await tx.quiz.create({data:{title:"Fixture",slug:tag,subjectId:subject.id}});
  const task=await tx.learningTask.create({data:{title:"Fixture task",groupId:group.id,teacherId:teacher.id,quizId:quiz.id,dueAt:new Date(now.getTime()+3600000),instructions:"",snapshot:{questions:[]},questionCount:0,recipients:{create:{assignment:{connect:{teacherId_studentId:{teacherId:teacher.id,studentId:student.id}}}}}}});
  await sendTaskReminders(tx,now);await sendTaskReminders(tx,now);
  assert.equal(await tx.notification.count({where:{dedupeKey:"task-reminder:"+task.id+":"+student.id}}),1);
  throw rollback;
 },{timeout:20000}),e=>e===rollback);}finally{await db.$disconnect();}
});
