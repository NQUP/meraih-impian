"use server";
import {redirect} from "next/navigation";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {snapshotSchema} from "@/lib/quiz";
import {finalizeExpiredAttempts} from "@/lib/attempts";
export async function startTask(form:FormData){
 const user=await requireUser();if(user.role!=="STUDENT")redirect("/dashboard");
 const id=z.string().uuid().safeParse(form.get("id"));if(!id.success)redirect("/tugas");
 await finalizeExpiredAttempts(user.id);
 const result=await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT id FROM learning_tasks WHERE id=${id.data}::uuid FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM users WHERE id=${user.id}::uuid FOR UPDATE`;
  await tx.$queryRaw`SELECT task_id FROM task_recipients WHERE task_id=${id.data}::uuid AND student_id=${user.id}::uuid FOR SHARE`;
  const recipient=await tx.taskRecipient.findFirst({where:{taskId:id.data,studentId:user.id,assignment:{teacher:{role:"TEACHER",disabledAt:null},student:{role:"STUDENT",disabledAt:null}}},select:{task:{select:{id:true,snapshot:true,dueAt:true,cancelledAt:true,quizId:true,quiz:{select:{slug:true,status:true,type:true}}}}}});
  if(!recipient)return {error:"Tugas tidak tersedia untuk akunmu."} as const;
  const task=recipient.task;
  const existing=await tx.quizAttempt.findUnique({where:{taskId_userId:{taskId:task.id,userId:user.id}},select:{id:true,status:true}});
  if(existing)return {id:existing.id,slug:task.quiz.slug,completed:existing.status==="COMPLETED"} as const;
  if(task.cancelledAt||task.dueAt<=new Date())return {error:"Tugas sudah ditutup."} as const;
  if(task.quiz.status!=="PUBLISHED"||task.quiz.type!=="PRACTICE")return {error:"Paket tidak tersedia. Hubungi guru."} as const;
  const snapshot=snapshotSchema.parse(task.snapshot);
  const questions=await tx.question.count({where:{id:{in:snapshot.questions.map(q=>q.id)},status:"PUBLISHED"}});
  if(questions!==snapshot.questions.length)return {error:"Ada soal yang tidak tersedia. Hubungi guru."} as const;
  const created=await tx.quizAttempt.create({data:{userId:user.id,quizId:task.quizId,taskId:task.id,snapshot,expiresAt:task.dueAt,totalCount:snapshot.questions.length,answers:{create:snapshot.questions.map(q=>({questionId:q.id}))}},select:{id:true}});
  return {id:created.id,slug:task.quiz.slug,completed:false} as const;
 });
 if("error" in result)redirect("/tugas/"+id.data+"?error="+encodeURIComponent(result.error??"Tugas tidak tersedia."));
 redirect(result.completed?"/hasil/"+result.id:"/latihan/"+result.slug+"/kerjakan?attempt="+result.id);
}
