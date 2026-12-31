"use server";
import {redirect} from "next/navigation";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {randomPracticePool} from "@/lib/random-practice";
import {recentAnswerHistory,outstandingMistakes} from "@/lib/learning-analytics";
import {snapshotSchema} from "@/lib/quiz";
import {allowRequest} from "@/lib/rate-limit";

export async function startRemedial(form:FormData){
 const user=await requireUser();if(user.role!=="STUDENT")redirect("/dashboard");
 const subjectId=z.string().uuid().safeParse(form.get("subjectId"));
 if(!subjectId.success)redirect("/remedial?error=Pelajaran+tidak+valid");
 if(!await allowRequest("start-remedial",user.id,10,60000))redirect("/remedial?error=Coba+lagi+sebentar");
 const result=await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT id FROM users WHERE id=${user.id}::uuid FOR UPDATE`;
  const active=await tx.quizAttempt.findFirst({where:{userId:user.id,status:"IN_PROGRESS",taskId:null,quiz:{generatedPractice:true}},select:{id:true,quiz:{select:{slug:true}}}});
  if(active)return {id:active.id,slug:active.quiz.slug};
  const history=outstandingMistakes(await recentAnswerHistory(tx,user.id));
  const ids=history.filter(a=>a.question.subjectId===subjectId.data).map(a=>a.questionId);
  const available=await tx.question.findMany({where:{...randomPracticePool(new Date()),id:{in:ids},subjectId:subjectId.data},include:{options:{orderBy:{sortOrder:"asc"}},subject:{select:{name:true}}}});
  const matching=new Map(available.map(q=>[q.id,q]));
  const questions=ids.flatMap(id=>{const q=matching.get(id);return q?[{id,content:q.content,imageUrl:q.imageUrl,questionType:q.questionType,correctAnswer:q.correctAnswer,explanation:q.explanation,options:q.options.map(o=>({label:o.label,content:o.content}))}]:[]}).slice(0,30);
  if(!questions.length)return null;
  const subject=available[0].subject;
  const slug="latihan-acak-system-"+subjectId.data;
  const quiz=await tx.quiz.upsert({where:{slug},create:{slug,title:"Latihan acak · "+subject.name,subjectId:subjectId.data,generatedPractice:true,status:"DRAFT",type:"PRACTICE"},update:{}});
  if(!quiz.generatedPractice||quiz.subjectId!==subjectId.data)return null;
  const snapshot=snapshotSchema.parse({title:"Remedial · "+subject.name,slug,passingScore:70,type:"PRACTICE",questions});
  const attempt=await tx.quizAttempt.create({data:{userId:user.id,quizId:quiz.id,totalCount:questions.length,snapshot,answers:{create:questions.map(q=>({questionId:q.id}))}}});
  return {id:attempt.id,slug};
 });
 if(!result)redirect("/remedial?error=Tidak+ada+soal+remedial+yang+tersedia");
 redirect("/latihan/"+result.slug+"/kerjakan?attempt="+result.id);
}
