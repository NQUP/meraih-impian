import "server-only";
import { readRows } from "@/lib/workbook";
import { prisma } from "@/lib/prisma";
import { questionHeaders } from "@/lib/csv";
import { questionSchema } from "@/lib/validations";
import { z } from "zod";

export async function prepareQuestionImport(form:FormData){
 const file=form.get("file");
 if(!(file instanceof File)||!file.size||file.size>500000)throw new Error("Pilih CSV atau XLSX maksimal 500 KB.");
 const ids=z.object({subjectId:z.string().uuid(),topicId:z.string().uuid().or(z.literal(""))}).parse({subjectId:form.get("subjectId"),topicId:form.get("topicId")??""});
 const subject=await prisma.subject.findUnique({where:{id:ids.subjectId}});
 if(!subject)throw new Error("Mata pelajaran tidak ditemukan.");
 if(ids.topicId&&!await prisma.topic.findFirst({where:{id:ids.topicId,subjectId:subject.id}}))throw new Error("Topik tidak sesuai.");
 const [header,...data]=await readRows(file);
 if(!header||header.join(",")!==questionHeaders.join(",")||!data.length||data.length>200)throw new Error("Gunakan template. Maksimal 200 soal per impor.");
 const prepared=data.map((row,i)=>{
  if(row.length!==questionHeaders.length)throw new Error(`Baris ${i+2}: jumlah kolom tidak sesuai.`);
  const parsed=questionSchema.safeParse({...Object.fromEntries(questionHeaders.map((h,j)=>[h,row[j]])),subjectId:subject.id,topicId:ids.topicId,educationLevelId:subject.educationLevelId,classId:subject.classId??"",status:"REVIEW"});
  if(!parsed.success)throw new Error(`Baris ${i+2}: ${parsed.error.issues[0]?.message}`);
  return parsed.data;
 });
 const codes=prepared.map(q=>q.code);
 if(new Set(codes).size!==codes.length||await prisma.question.count({where:{code:{in:codes}}}))throw new Error("Kode soal duplikat. Tidak ada soal yang diimpor.");
 return {prepared,subject,topicId:ids.topicId};
}
