import { questionKey, questionOptions } from "@/lib/question-types";
import "server-only";
import { readRows } from "@/lib/workbook";
import { prisma } from "@/lib/prisma";
import { questionHeaders,legacyQuestionHeaders } from "@/lib/csv";
import { questionSchema } from "@/lib/validations";
import { notifyAdmins } from "@/lib/notify-admins";
import { z } from "zod";

export async function prepareQuestionImport(form:FormData){
 const file=form.get("file");
 if(!(file instanceof File)||!file.size||file.size>500000)throw new Error("Pilih CSV atau XLSX maksimal 500 KB.");
 const ids=z.object({subjectId:z.string().uuid(),topicId:z.string().uuid().or(z.literal(""))}).parse({subjectId:form.get("subjectId"),topicId:form.get("topicId")??""});
 const subject=await prisma.subject.findUnique({where:{id:ids.subjectId}});
 if(!subject)throw new Error("Mata pelajaran tidak ditemukan.");
 if(ids.topicId&&!await prisma.topic.findFirst({where:{id:ids.topicId,subjectId:subject.id}}))throw new Error("Topik tidak sesuai.");
 const [header,...data]=await readRows(file);
 const columns=header?.join(",")===legacyQuestionHeaders.join(",")?legacyQuestionHeaders:header?.join(",")===questionHeaders.join(",")?questionHeaders:null;
 if(!columns||!data.length||data.length>200)throw new Error("Gunakan template. Maksimal 200 soal per impor.");
 const prepared=data.map((row,i)=>{
  if(row.length!==columns.length)throw new Error(`Baris ${i+2}: jumlah kolom tidak sesuai.`);
  const parsed=questionSchema.safeParse({...Object.fromEntries(columns.map((h,j)=>[h,row[j]])),questionType:columns===legacyQuestionHeaders?"SINGLE_CHOICE":row[11]||"SINGLE_CHOICE",subjectId:subject.id,topicId:ids.topicId,educationLevelId:subject.educationLevelId,classId:subject.classId??"",status:"REVIEW"});
  if(!parsed.success)throw new Error(`Baris ${i+2}: ${parsed.error.issues[0]?.message}`);
  return parsed.data;
 });
 const codes=prepared.map(q=>q.code);
 if(new Set(codes).size!==codes.length||await prisma.question.count({where:{code:{in:codes}}}))throw new Error("Kode soal duplikat. Tidak ada soal yang diimpor.");
 return {prepared,subject,topicId:ids.topicId};
}

// Shared by the admin and teacher actions, after their respective role checks.
// The author and initial status are always determined on the server.
export async function saveQuestionImport(actorId:string,form:FormData){
 const {prepared,subject,topicId}=await prepareQuestionImport(form);
 await prisma.$transaction(async tx=>{
  for(const q of prepared)await tx.question.create({data:{
   code:q.code,content:q.content,subjectId:subject.id,topicId:topicId||null,
   educationLevelId:subject.educationLevelId,classId:subject.classId,
   status:"REVIEW",difficulty:q.difficulty,questionType:q.questionType,correctAnswer:questionKey(q),
   explanation:q.explanation,semester:q.semester?Number(q.semester):null,
   curriculum:q.curriculum||null,createdById:actorId,
   options:{create:questionOptions(q)}
  }});
  const actor=await tx.user.findUnique({where:{id:actorId},select:{role:true,name:true}});
  if(actor?.role==="TEACHER")await notifyAdmins(tx,"Impor soal menunggu review",actor.name+" mengajukan "+prepared.length+" soal.","/admin/review");
  await tx.auditLog.create({data:{actorId,action:"QUESTION_IMPORT",resourceId:String(prepared.length)}});
 },{timeout:30000});
 return prepared.length;
}

export function questionImportError(error:unknown,fallback="Impor gagal. Tidak ada data tersimpan."){
 // Input/parser errors are useful to the user, while Prisma/transaction errors
 // must not reveal database details (including concurrent duplicate inserts).
 if(error && typeof error==="object" && "code" in error && error.code==="P2002")return "Kode soal duplikat. Tidak ada soal yang diimpor.";
 if(error instanceof Error && !error.message.includes("prisma.") && !error.name.startsWith("Prisma"))return error.message.slice(0,240);
 return fallback;
}
