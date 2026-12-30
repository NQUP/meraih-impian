import {getCurriculumScope,curriculumContentWhere} from "./teacher-curriculum";
import type {PrismaClient} from "@prisma/client";
import {Prisma} from "@prisma/client";
import {bulkRequestSchema,isBulkActionAllowed,versionedQuestionWhere,type BulkRequest} from "./question-bulk";

type Actor={id:string;role:string};
const actionNames={publish:"QUESTION_REVIEW_PUBLISH",revision:"QUESTION_REVISION",submit:"QUESTION_BULK_PUBLISH",delete:"QUESTION_DRAFT_DELETE"} as const;

// All batches commit together. Only the original reviewed version and authorized status/owner
// can be changed; notifications are grouped per teacher, but audit logs remain per question.
export async function applyQuestionBulk(prisma:PrismaClient,actor:Actor,request:BulkRequest){
 const parsed=bulkRequestSchema.parse(request);
 if((parsed.scope==="admin"?actor.role!=="ADMIN":actor.role!=="TEACHER")||!isBulkActionAllowed(parsed.scope,parsed.action))throw new Error("Forbidden");
 const {scope,filter,action,entries,note}=parsed;
 const sorted=[...entries].sort((a,b)=>a[0].localeCompare(b[0]));
 return prisma.$transaction(async tx=>{
  // Recheck authorization against the live account inside the transaction.
  const live=await tx.user.findFirst({where:{id:actor.id,role:scope==="admin"?"ADMIN":"TEACHER",disabledAt:null},select:{id:true,name:true}});
  if(!live)throw new Error("Forbidden");
  const curriculum=await getCurriculumScope(tx,actor,true);
  // Acquire locks in stable ID order before processing batches. Restrict teacher locks to own drafts.
  const ids=Prisma.join(sorted.map(([id])=>Prisma.sql`${id}::uuid`));
  if(scope==="admin"){
   await tx.$queryRaw`SELECT id FROM questions WHERE id IN (${ids}) AND status IN ('DRAFT','REVIEW','PUBLISHED') ORDER BY id FOR UPDATE`;
  }else{
   await tx.$queryRaw`SELECT id FROM questions WHERE id IN (${ids}) AND status='DRAFT' AND created_by_id=${actor.id}::uuid ORDER BY id FOR UPDATE`;
  }
  // An older task can retain a question in its immutable JSON snapshot even
  // after a reusable package was edited. Preserve that question as well.
  const snapshotIds=action==="delete"?await tx.$queryRaw<{id:string}[]>`
   SELECT DISTINCT q.value->>'id' AS id
   FROM learning_tasks t
   CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(t.snapshot->'questions')='array' THEN t.snapshot->'questions' ELSE '[]'::jsonb END) q
   WHERE q.value->>'id' IN (${Prisma.join(sorted.map(([id])=>id))})
  `:[];
  const protectedIds=new Set(snapshotIds.map(row=>row.id));
  let changed=0;
  const byTeacher=new Map<string,number>();
  for(let start=0;start<sorted.length;start+=200){
   const where:Prisma.QuestionWhereInput={AND:[versionedQuestionWhere(scope,filter,actor.id,sorted.slice(start,start+200)),curriculumContentWhere(curriculum),...(scope==="admin"?[{status:action==="publish"?{in:["DRAFT","REVIEW"] as Prisma.EnumQuestionStatusFilter["in"]}:{in:["REVIEW","PUBLISHED"] as Prisma.EnumQuestionStatusFilter["in"]}}]:[])]};
   let rows:{id:string;createdById:string|null}[];
   if(action==="delete"){
    // No deletion of questions with existing packages, answers, bookmarks or reports.
    const safeWhere:Prisma.QuestionWhereInput={AND:[where,{id:{notIn:sorted.slice(start,start+200).map(([id])=>id).filter(id=>protectedIds.has(id))},quizQuestions:{none:{}},quizAnswers:{none:{}},favorites:{none:{}},reports:{none:{}}}]};
    rows=await tx.question.findMany({where:safeWhere,select:{id:true,createdById:true}});
    if(rows.length){
     const removed=await tx.question.deleteMany({where:{id:{in:rows.map(r=>r.id)},AND:[safeWhere]}});
     if(removed.count!==rows.length)throw new Error("Question state changed during deletion");
    }
   }else{
    rows=await tx.question.updateManyAndReturn({where,data:(action==="publish"||action==="submit")?{status:"PUBLISHED",reviewNote:null}:action==="revision"?{status:"DRAFT",reviewNote:note!}:{status:"REVIEW",reviewNote:null},select:{id:true,createdById:true}});
   }
   if(!rows.length)continue;
   changed+=rows.length;
   await tx.auditLog.createMany({data:rows.map(r=>({actorId:actor.id,action:actionNames[action],resourceId:r.id}))});
   if(scope==="admin")for(const row of rows){if(row.createdById)byTeacher.set(row.createdById,(byTeacher.get(row.createdById)??0)+1);}
  }
  if(byTeacher.size){
   const teachers=await tx.user.findMany({where:{id:{in:[...byTeacher.keys()]},role:"TEACHER",disabledAt:null},select:{id:true}});
   if(teachers.length)await tx.notification.createMany({data:teachers.map(t=>({userId:t.id,title:action==="publish"?"Soal diterbitkan":"Soal perlu revisi",body:action==="publish"?byTeacher.get(t.id)+" soal telah diterbitkan admin.":byTeacher.get(t.id)+" soal dikembalikan. Buka manajemen soal untuk melihat catatan.",href:"/guru/soal"}))});
  }
  return {changed,skipped:entries.length-changed};
 },{timeout:60000});
}
