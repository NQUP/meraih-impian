"use server";

import {revalidatePath} from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { modalFailure,modalSuccess,type ModalResult } from "@/lib/modal-result";

const root = "/admin/review";
const back = (message:string) => redirect(root+"?message="+encodeURIComponent(message));

export async function requestQuestionRevision(form:FormData):Promise<ModalResult>{
  const admin=await requireAdmin();
  const parsed=z.object({id:z.string().uuid(),note:z.string().trim().min(5).max(500),version:z.string().datetime()}).safeParse(Object.fromEntries(form));
  if(!parsed.success)return modalFailure("Catatan revisi wajib diisi (5–500 karakter).");
  const {id,note,version}=parsed.data;
  const count=await prisma.$transaction(async tx=>{
    const updated=await tx.question.updateMany({where:{id,status:{in:["REVIEW","PUBLISHED"]},updatedAt:new Date(version)},data:{status:"DRAFT",reviewNote:note}});
    if(updated.count){
      const q=await tx.question.findUniqueOrThrow({where:{id},select:{createdById:true,code:true}});
      if(q.createdById&&await tx.user.findFirst({where:{id:q.createdById,role:"TEACHER",disabledAt:null},select:{id:true}}))await tx.notification.create({data:{userId:q.createdById,title:"Soal perlu revisi: "+q.code,body:note,href:"/guru/soal?edit="+id}});
      await tx.auditLog.create({data:{actorId:admin.id,action:"QUESTION_REVISION",resourceId:id}});
    }
    return updated.count;
  });
  revalidatePath("/bank-soal");revalidatePath("/tryout");revalidatePath("/guru/soal");
  if(!count)return modalFailure("Versi soal berubah. Muat ulang daftar sebelum mengirim catatan.");
  revalidatePath(root);
  return modalSuccess("Soal ditarik ke draf untuk revisi.");
}

export async function createTopicPractice(form:FormData){
  const admin=await requireAdmin();
  const parsed=z.string().uuid().safeParse(form.get("topicId"));
  if(!parsed.success)return back("Pilih topik yang valid.");
  const topic=await prisma.topic.findUnique({where:{id:parsed.data},include:{subject:{include:{educationLevel:true,class:true}}}});
  if(!topic)return back("Topik tidak ditemukan.");
  const slug="latihan-topik-"+topic.id;
  const quiz=await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT id FROM topics WHERE id=${topic.id}::uuid FOR UPDATE`;
    const current=await tx.quiz.findUnique({where:{slug}});
    if(current)return current;
    const questions=await tx.question.findMany({where:{topicId:topic.id,subjectId:topic.subjectId,status:"PUBLISHED"},orderBy:{code:"asc"},select:{id:true},take:50});
    if(!questions.length)return null;
    return tx.quiz.create({data:{title:("Latihan "+topic.name+" · "+topic.subject.educationLevel.name+" "+(topic.subject.class?.name??"")).slice(0,160),slug,description:"Latihan mandiri untuk topik "+topic.name,subjectId:topic.subjectId,topicId:topic.id,type:"PRACTICE",status:"DRAFT",createdById:admin.id,premium:false,quizQuestions:{create:questions.map((q,i)=>({questionId:q.id,sortOrder:i+1}))}}});
  });
  if(!quiz)return back("Terbitkan beberapa soal topik ini terlebih dahulu.");
  await audit(admin.id,"TOPIC_PRACTICE",quiz.id);
  redirect("/admin/paket?edit="+quiz.id);
}
