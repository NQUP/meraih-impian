"use server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { prepareQuestionImport } from "@/lib/question-import";
import { redirect } from "next/navigation";
export async function importQuestions(form:FormData){
 const admin=await requireAdmin();
 let count=0;
 try{
  const {prepared,subject,topicId}=await prepareQuestionImport(form);
  await prisma.$transaction(async tx=>{
   for(const q of prepared)await tx.question.create({data:{code:q.code,content:q.content,subjectId:subject.id,topicId:topicId||null,educationLevelId:subject.educationLevelId,classId:subject.classId,status:"REVIEW",difficulty:q.difficulty,correctAnswer:q.correctAnswer,explanation:q.explanation,semester:q.semester?Number(q.semester):null,curriculum:q.curriculum||null,createdById:admin.id,options:{create:(["A","B","C","D"] as const).map((label,i)=>({label,content:q[`option${label}`],sortOrder:i+1,isCorrect:q.correctAnswer===label}))}}});
   await tx.auditLog.create({data:{actorId:admin.id,action:"QUESTION_IMPORT",resourceId:String(prepared.length)}});
  },{timeout:30000});
  count=prepared.length;
 }catch(error){
  const msg=error instanceof Error&&!error.message.includes("prisma.")?error.message.slice(0,240):"Impor gagal. Tidak ada data tersimpan.";
  redirect("/admin/impor?error="+encodeURIComponent(msg));
 }
 redirect("/admin/impor?success="+count);
}
