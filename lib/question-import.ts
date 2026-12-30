import { questionKey, questionOptions,normalizeText } from "@/lib/question-types";
import "server-only";
import type {Prisma} from "@prisma/client";
import { readRows } from "@/lib/workbook";
import { prisma } from "@/lib/prisma";
import { questionHeaders,legacyQuestionHeaders,automaticQuestionHeaders } from "@/lib/csv";
import { questionSchema } from "@/lib/validations";
import { getCurriculumScope,permitsSubject,curriculumError } from "@/lib/teacher-curriculum";
import { nextQuestionCode } from "@/lib/question-code";
import { z } from "zod";

type Actor={id:string;role:string};
export async function prepareQuestionImport(actor:Actor,form:FormData,db:Prisma.TransactionClient=prisma,lock=false){
 const file=form.get("file");
 if(!(file instanceof File)||!file.size||file.size>500000)throw new Error("Pilih CSV atau XLSX maksimal 500 KB.");
 const ids=z.object({subjectId:z.string().uuid(),topicId:z.string().uuid().or(z.literal("")),status:z.enum(["DRAFT","PUBLISHED"])}).parse({subjectId:form.get("subjectId"),topicId:form.get("topicId")??"",status:form.get("status")??"DRAFT"});
 const scope=await getCurriculumScope(db,actor,lock);
 if(!permitsSubject(scope,ids.subjectId))throw new Error(curriculumError);
 if(lock)await db.$queryRaw`SELECT id FROM subjects WHERE id=${ids.subjectId}::uuid FOR UPDATE`;
 const subject=await db.subject.findUnique({where:{id:ids.subjectId}});
 if(!subject)throw new Error("Mata pelajaran tidak ditemukan.");
 if(ids.topicId&&!await db.topic.findFirst({where:{id:ids.topicId,subjectId:subject.id}}))throw new Error("Topik tidak sesuai.");
 const [header,...data]=await readRows(file);
 const columns=[automaticQuestionHeaders,questionHeaders,legacyQuestionHeaders].find(h=>header?.join(",")===h.join(","));
 if(!columns||!data.length||data.length>200)throw new Error("Gunakan template. Maksimal 200 soal per impor.");
 const prepared=data.map((row,i)=>{
  if(row.length!==columns.length)throw new Error(`Baris ${i+2}: jumlah kolom tidak sesuai.`);
  const values=Object.fromEntries(columns.map((h,j)=>[h,row[j]]));
  // Backward-compatible old templates: code is never trusted or reused.
  delete values.code;
  const parsed=questionSchema.safeParse({...values,questionType:values.questionType||"SINGLE_CHOICE",subjectId:subject.id,topicId:ids.topicId,educationLevelId:subject.educationLevelId,classId:subject.classId??"",status:ids.status});
  if(!parsed.success)throw new Error(`Baris ${i+2}: ${parsed.error.issues[0]?.message}`);
  return parsed.data;
 });
 // Serialize imports for the same subject and check normalized text both in the file
 // and in the database. Existing questions are never overwritten by an import.
 const existing=await db.question.findMany({where:{subjectId:subject.id},select:{content:true}});
 const seen=new Set(existing.map(q=>normalizeText(q.content)));
 for(const [i,q] of prepared.entries()){
  const fingerprint=normalizeText(q.content);
  if(seen.has(fingerprint))throw new Error(`Baris ${i+2}: isi soal duplikat dalam file atau bank soal. Tidak ada soal yang diimpor.`);
  seen.add(fingerprint);
 }
 return {prepared,subject,topicId:ids.topicId,status:ids.status};
}
export async function saveQuestionImport(actor:Actor,form:FormData){
 return prisma.$transaction(async tx=>{
  const {prepared,subject,topicId,status}=await prepareQuestionImport(actor,form,tx,true);
  for(const q of prepared)await tx.question.create({data:{
   code:await nextQuestionCode(tx,subject.educationLevelId),content:q.content,subjectId:subject.id,topicId:topicId||null,
   educationLevelId:subject.educationLevelId,classId:subject.classId,
   status,difficulty:q.difficulty,questionType:q.questionType,correctAnswer:questionKey(q),
   explanation:q.explanation,semester:q.semester?Number(q.semester):null,
   curriculum:q.curriculum||null,createdById:actor.id,
   options:{create:questionOptions(q)}
  }});
  await tx.auditLog.create({data:{actorId:actor.id,action:"QUESTION_IMPORT",resourceId:String(prepared.length)}});
  return prepared.length;
 },{timeout:60000});
}
export function questionImportError(error:unknown,fallback="Impor gagal. Tidak ada data tersimpan."){
 if(error && typeof error==="object" && "code" in error && error.code==="P2002")return "Kode otomatis berbenturan. Coba lagi; tidak ada soal yang diimpor.";
 if(error instanceof Error && !error.message.includes("prisma.") && !error.name.startsWith("Prisma"))return error.message.slice(0,240);
 return fallback;
}
