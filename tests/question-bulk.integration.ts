import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {PrismaClient} from "@prisma/client";
import {applyQuestionBulk} from "../lib/question-bulk-service";
import {bulkFilterFromParams,type BulkEntry} from "../lib/question-bulk";

test("bulk review/submit/delete honor filters, roles, versions and history",{skip:process.env.RUN_DB_INTEGRATION!=="1"},async()=>{
 const prisma=new PrismaClient(),tag="BULK-"+randomUUID();
 const userIds:string[]=[],questionIds:string[]=[],quizIds:string[]=[],groupIds:string[]=[],taskIds:string[]=[];
 const entries=(rows:{id:string;updatedAt:Date}[]):BulkEntry[]=>rows.map(q=>[q.id,q.updatedAt.toISOString()]);
 try{
  const makeUser=async(role:"ADMIN"|"TEACHER",suffix:string)=>{const u=await prisma.user.create({data:{name:"Test "+suffix,email:tag+"-"+suffix+"@example.test",passwordHash:"fixture",role,teacherAllCurriculum:role==="TEACHER"}});userIds.push(u.id);return u;};
  const [admin,teacher,other]=await Promise.all([makeUser("ADMIN","admin"),makeUser("TEACHER","teacher"),makeUser("TEACHER","other")]);
  const subject=await prisma.subject.findFirstOrThrow();
  const make=async(n:number,status:"DRAFT"|"REVIEW"|"PUBLISHED",owner:string,prefix=tag)=>{const rows=await prisma.question.createManyAndReturn({data:Array.from({length:n},(_,i)=>({code:prefix+"-"+randomUUID().slice(0,8)+"-"+i,content:"Bulk fixture question",subjectId:subject.id,educationLevelId:subject.educationLevelId,classId:subject.classId,correctAnswer:"A",status,createdById:owner,explanation:"Fixture"})),select:{id:true,updatedAt:true}});questionIds.push(...rows.map(q=>q.id));return rows;};
  const reviews=await make(31,"REVIEW",teacher.id),outside=await make(1,"REVIEW",other.id,"OUTSIDE-"+randomUUID()),drafts=await make(24,"DRAFT",teacher.id),foreign=await make(1,"DRAFT",other.id),published=await make(1,"PUBLISHED",teacher.id);
  const filter=bulkFilterFromParams({q:tag,status:"REVIEW"});
  // Preserve a save that occurred after the visible checkbox snapshot.
  await prisma.question.update({where:{id:reviews[0].id},data:{updatedAt:new Date(reviews[0].updatedAt.getTime()+1000)}});
  const legacy=await applyQuestionBulk(prisma,admin,{scope:"admin",filter,action:"publish",entries:entries([...reviews,...outside])});
  assert.deepEqual(legacy,{changed:30,skipped:2});
  assert.equal(await prisma.question.count({where:{id:{in:reviews.map(q=>q.id)},status:"PUBLISHED"} }),30);
  assert.equal(await prisma.notification.count({where:{userId:teacher.id,title:"Soal diterbitkan"}}),1);
  assert.equal(await prisma.auditLog.count({where:{actorId:admin.id,action:"QUESTION_REVIEW_PUBLISH"}}),30);
  const updated=await prisma.question.findUniqueOrThrow({where:{id:reviews[0].id}});
  assert.deepEqual(await applyQuestionBulk(prisma,admin,{scope:"admin",filter,action:"revision",entries:entries([updated]),note:"Perbaiki kunci dan pembahasan."}),{changed:1,skipped:0});
  assert.equal((await prisma.question.findUniqueOrThrow({where:{id:updated.id}})).reviewNote,"Perbaiki kunci dan pembahasan.");
  await assert.rejects(applyQuestionBulk(prisma,teacher,{scope:"admin",filter,action:"publish",entries:entries(reviews)}),/Forbidden/);
  const teacherFilter=bulkFilterFromParams({q:tag,status:"DRAFT"});
  assert.deepEqual(await applyQuestionBulk(prisma,teacher,{scope:"teacher",filter:teacherFilter,action:"submit",entries:entries([...drafts.slice(0,21),...foreign,...published])}),{changed:21,skipped:2});
  assert.equal(await prisma.question.count({where:{id:{in:drafts.slice(0,21).map(q=>q.id)},status:"PUBLISHED"}}),21);
  const [remove,linked,snapshot]=drafts.slice(21);
  await prisma.user.update({where:{id:teacher.id},data:{teacherAllCurriculum:false}});
  assert.deepEqual(await applyQuestionBulk(prisma,teacher,{scope:"teacher",filter:teacherFilter,action:"publish",entries:entries([remove])}),{changed:0,skipped:1});
  await prisma.teacherCurriculum.create({data:{teacherId:teacher.id,subjectId:subject.id}});
  const quiz=await prisma.quiz.create({data:{title:"Protected fixture",slug:tag,subjectId:subject.id,status:"DRAFT",quizQuestions:{create:{questionId:linked.id,sortOrder:1}}}});quizIds.push(quiz.id);
  const group=await prisma.studyGroup.create({data:{teacherId:teacher.id,name:tag}});groupIds.push(group.id);
  const task=await prisma.learningTask.create({data:{title:"Protected snapshot",teacherId:teacher.id,groupId:group.id,quizId:quiz.id,instructions:"Fixture",dueAt:new Date(Date.now()+60000),questionCount:1,snapshot:{questions:[{id:snapshot.id}]}}});taskIds.push(task.id);
  assert.deepEqual(await applyQuestionBulk(prisma,teacher,{scope:"teacher",filter:teacherFilter,action:"delete",entries:entries([remove,linked,snapshot,...foreign,...published])}),{changed:1,skipped:4});
  assert.equal(await prisma.question.count({where:{id:remove.id}}),0);
  assert.equal(await prisma.question.count({where:{id:{in:[linked.id,snapshot.id,foreign[0].id,published[0].id]}}}),4);
  assert.equal(await prisma.notification.count({where:{userId:admin.id,title:"Soal menunggu review"}}),0);
 }finally{
  await prisma.learningTask.deleteMany({where:{id:{in:taskIds}}});
  await prisma.studyGroup.deleteMany({where:{id:{in:groupIds}}});
  await prisma.quiz.deleteMany({where:{id:{in:quizIds}}});
  await prisma.question.deleteMany({where:{id:{in:questionIds}}});
  await prisma.auditLog.deleteMany({where:{actorId:{in:userIds}}});
  await prisma.user.deleteMany({where:{id:{in:userIds}}});
  await prisma.$disconnect();
 }
});
