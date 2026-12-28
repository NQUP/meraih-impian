"use server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseCsv,questionHeaders } from "@/lib/csv";
import { questionSchema } from "@/lib/validations";
import { redirect } from "next/navigation";
import { z } from "zod";
export async function importQuestions(form:FormData){
 const admin=await requireAdmin();
 const fail=(msg:string):never=>redirect("/admin/impor?error="+encodeURIComponent(msg));
 const file=form.get("file");
 if(!(file instanceof File)||!file.size||file.size>500000)fail("Pilih CSV maksimal 500 KB.");
 const subjectId=String(form.get("subjectId")??"");
 const topicId=String(form.get("topicId")??"");
 if(!z.string().uuid().safeParse(subjectId).success)fail("Mata pelajaran tidak valid.");
 const subject=await prisma.subject.findUnique({where:{id:subjectId}});
 if(!subject)throw new Error("Mata pelajaran tidak ditemukan.");
 if(topicId&&(!z.string().uuid().safeParse(topicId).success||!await prisma.topic.findFirst({where:{id:topicId,subjectId}})))fail("Topik tidak sesuai.");
 let rows:string[][]=[];
 try{rows=parseCsv(await (file as File).text());}catch{fail("Format CSV tidak valid.");}
 const [header,...data]=rows;
 if(!header||header.join(",")!==questionHeaders.join(",")||!data.length||data.length>200)fail("Gunakan template. Maksimal 200 soal per impor.");
 const prepared=data.map((row,i)=>{
  if(row.length!==questionHeaders.length)fail(`Baris ${i+2}: jumlah kolom tidak sesuai.`);
  const parsed=questionSchema.safeParse({...Object.fromEntries(questionHeaders.map((h,j)=>[h,row[j]])),subjectId,topicId,educationLevelId:subject.educationLevelId,classId:subject.classId??"",status:"REVIEW"});
  if(!parsed.success)return fail(`Baris ${i+2}: ${parsed.error.issues[0]?.message}`);
  return parsed.data;
 });
 const codes=prepared.map(q=>q.code);
 if(new Set(codes).size!==codes.length||await prisma.question.count({where:{code:{in:codes}}}))fail("Kode soal duplikat. Tidak ada soal yang diimpor.");
 try{
  await prisma.$transaction(async tx=>{
   for(const q of prepared)await tx.question.create({data:{code:q.code,content:q.content,subjectId,topicId:topicId||null,educationLevelId:subject.educationLevelId,classId:subject.classId,status:"REVIEW",difficulty:q.difficulty,correctAnswer:q.correctAnswer,explanation:q.explanation,semester:q.semester?Number(q.semester):null,curriculum:q.curriculum||null,createdById:admin.id,options:{create:(["A","B","C","D"] as const).map((label,i)=>({label,content:q[`option${label}`],sortOrder:i+1,isCorrect:q.correctAnswer===label}))}}});
   await tx.auditLog.create({data:{actorId:admin.id,action:"QUESTION_IMPORT",resourceId:String(prepared.length)}});
  },{timeout:30000});
 }catch{fail("Impor gagal. Tidak ada data tersimpan. Periksa kode dan relasi soal.");}
 redirect("/admin/impor?success="+prepared.length);
}
