"use server";
import {randomUUID} from "node:crypto";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {getCurriculumScope,permitsSubject} from "@/lib/teacher-curriculum";
import {nextQuestionCode} from "@/lib/question-code";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {z} from "zod";

export async function duplicateQuestion(form:FormData){
 const user=await requireUser();if(user.role!=="TEACHER"&&user.role!=="ADMIN")redirect("/dashboard");
 const teacher=user.role==="TEACHER",path=teacher?"/guru/soal":"/admin/soal",id=z.string().uuid().safeParse(form.get("id"));
 if(!id.success)redirect(path+"?error=Soal+tidak+valid");
 const copy=await prisma.$transaction(async tx=>{
  const scope=await getCurriculumScope(tx,user,true);
  await tx.$queryRaw`SELECT id FROM questions WHERE id=${id.data}::uuid FOR SHARE`;
  const q=await tx.question.findFirst({where:{id:id.data,...(teacher?{createdById:user.id}:{})},include:{options:{orderBy:{sortOrder:"asc"}}}});
  if(!q||!permitsSubject(scope,q.subjectId))return null;
  const created=await tx.question.create({data:{code:await nextQuestionCode(tx,q.educationLevelId),createdById:user.id,status:"DRAFT",content:q.content,explanation:q.explanation,imageUrl:q.imageUrl,educationLevelId:q.educationLevelId,classId:q.classId,subjectId:q.subjectId,topicId:q.topicId,semester:q.semester,curriculum:q.curriculum,difficulty:q.difficulty,questionType:q.questionType,correctAnswer:q.correctAnswer,options:{create:q.options.map(({label,content,sortOrder,isCorrect})=>({label,content,sortOrder,isCorrect}))}}});
  await tx.auditLog.create({data:{actorId:user.id,action:"QUESTION_DUPLICATE",resourceId:created.id}});return created.id;
 });
 if(!copy)redirect(path+"?error=Soal+tidak+dapat+disalin");
 revalidatePath(path);redirect(teacher?path+"/"+copy:path+"?edit="+copy);
}

export async function duplicatePackage(form:FormData){
 const user=await requireUser();if(user.role!=="TEACHER"&&user.role!=="ADMIN")redirect("/dashboard");
 const teacher=user.role==="TEACHER",path=teacher?"/guru/paket":"/admin/paket",id=z.string().uuid().safeParse(form.get("id"));
 if(!id.success)redirect(path+"?error=Paket+tidak+valid");
 const copy=await prisma.$transaction(async tx=>{
  const scope=await getCurriculumScope(tx,user,true);
  await tx.$queryRaw`SELECT id FROM quizzes WHERE id=${id.data}::uuid FOR SHARE`;
  const q=await tx.quiz.findFirst({where:{id:id.data,generatedPractice:false,...(teacher?{createdById:user.id}:{})},include:{quizQuestions:{orderBy:{sortOrder:"asc"},include:{question:{select:{subjectId:true,topicId:true}}}}}});
  if(!q||!permitsSubject(scope,q.subjectId)||q.quizQuestions.some(r=>!permitsSubject(scope,r.question.subjectId)))return null;
  const created=await tx.quiz.create({data:{title:("Salinan · "+q.title).slice(0,160),slug:"salinan-"+randomUUID(),description:q.description,subjectId:q.subjectId,topicId:q.topicId,type:q.type,status:"DRAFT",createdById:user.id,premium:false,startsAt:null,endsAt:null,maxAttempts:q.maxAttempts,durationMinutes:q.durationMinutes,passingScore:q.passingScore,semester:q.semester,curriculum:q.curriculum,quizQuestions:{create:q.quizQuestions.map(({questionId,sortOrder})=>({questionId,sortOrder}))}}});
  await tx.auditLog.create({data:{actorId:user.id,action:"PACKAGE_DUPLICATE",resourceId:created.id}});return created.id;
 });
 if(!copy)redirect(path+"?error=Paket+tidak+dapat+disalin");
 revalidatePath(path);redirect(path+"?edit="+copy+"&message=Salinan+paket+dibuat+sebagai+draf");
}
