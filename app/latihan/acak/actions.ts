"use server";
import { randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";
import {randomPracticePool} from "@/lib/random-practice";
import { snapshotSchema } from "@/lib/quiz";

const schema=z.object({subjectId:z.string().uuid(),topicId:z.string().uuid().or(z.literal("")),difficulty:z.enum(["","1","2","3"]),semester:z.enum(["","1","2"]),curriculum:z.string().trim().max(80).optional(),mode:z.enum(["random","diagnostic"]).optional(),count:z.coerce.number().int().min(1).max(30)});
export async function generatePractice(form:FormData){
 const user=await requireUser();
 if(user.role!=="STUDENT")redirect("/bank-soal");
 const fail=(message:string):never=>redirect("/latihan/acak?error="+encodeURIComponent(message));
 const parsed=schema.safeParse(Object.fromEntries(form));
 if(!parsed.success)return fail("Pilihan latihan tidak valid.");
 if(!await allowRequest("generate-practice",user.id,10,60000))return fail("Tunggu sebentar sebelum membuat latihan lagi.");
 const input=parsed.data;
 const result=await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT id FROM users WHERE id=${user.id}::uuid FOR UPDATE`;
  const existing=await tx.quizAttempt.findFirst({where:{userId:user.id,status:"IN_PROGRESS",taskId:null,quiz:{generatedPractice:true}},select:{id:true,quiz:{select:{slug:true}}}});
  if(existing)return {id:existing.id,slug:existing.quiz.slug};
  const subject=await tx.subject.findUnique({where:{id:input.subjectId},select:{id:true,name:true}});
  if(!subject)return null;
  const topic=input.topicId?await tx.topic.findFirst({where:{id:input.topicId,subjectId:subject.id},select:{id:true,name:true}}):null;
  if(input.topicId&&!topic)return null;
  const where={...randomPracticePool(new Date()),subjectId:subject.id,...(topic?{topicId:topic.id}:{}),...(input.difficulty?{difficulty:Number(input.difficulty)}:{}),...(input.semester?{semester:Number(input.semester)}:{}),...(input.curriculum?{curriculum:input.curriculum}:{})};
  const pool=await tx.question.findMany({where,select:{id:true,topicId:true}});
  if(pool.length<input.count)return {available:pool.length};
  for(let i=pool.length-1;i>0;i--){const j=randomInt(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
  let ids:string[];
  if(input.mode==="diagnostic"){
   const buckets=new Map<string,typeof pool>();
   for(const q of pool){const key=q.topicId??"",rows=buckets.get(key)??[];rows.push(q);buckets.set(key,rows);}
   ids=[];while(ids.length<input.count){for(const bucket of buckets.values()){const question=bucket.pop();if(question)ids.push(question.id);if(ids.length===input.count)break;}}
  }else ids=pool.slice(0,input.count).map(q=>q.id);
  const selected=await tx.question.findMany({where:{...where,id:{in:ids}},include:{options:{orderBy:{sortOrder:"asc"}}}});
  if(selected.length!==ids.length)return {available:selected.length};
  const slug="latihan-acak-system-"+subject.id;
  const quiz=await tx.quiz.upsert({where:{slug},create:{slug,title:("Latihan acak · "+subject.name).slice(0,160),subjectId:subject.id,generatedPractice:true,status:"DRAFT",type:"PRACTICE"},update:{}});
  if(!quiz.generatedPractice||quiz.subjectId!==subject.id)return null;
  const questions=ids.map(id=>selected.find(q=>q.id===id)!).map(q=>({id:q.id,content:q.content,imageUrl:q.imageUrl,questionType:q.questionType,correctAnswer:q.correctAnswer,explanation:q.explanation,options:q.options.map(o=>({label:o.label,content:o.content}))}));
  const snapshot=snapshotSchema.parse({title:(input.mode==="diagnostic"?"Tes diagnostik · ":"Latihan acak · ")+(topic?.name??subject.name),slug,passingScore:70,type:"PRACTICE",questions});
  const attempt=await tx.quizAttempt.create({data:{userId:user.id,quizId:quiz.id,snapshot,totalCount:questions.length,answers:{create:questions.map(q=>({questionId:q.id}))}}});
  return {id:attempt.id,slug};
 });
 if(!result)return fail("Mata pelajaran atau topik tidak tersedia.");
 if("available" in result)return fail(`Hanya tersedia ${result.available} soal sesuai filter. Kurangi jumlah soal atau perluas filter.`);
 redirect(`/latihan/${result.slug}/kerjakan?attempt=${result.id}`);
}
