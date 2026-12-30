"use server";
import {getCurriculumScope,curriculumContentWhere,permitsSubject} from "@/lib/teacher-curriculum";
import {Prisma} from "@prisma/client";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {parseWibDate} from "@/lib/tryout";
import {snapshotSchema} from "@/lib/quiz";
const uuid=z.string().uuid();
export async function createTask(_state:{error:string},form:FormData):Promise<{error:string}>{
 const teacher=await requireUser();if(teacher.role!=="TEACHER")redirect("/dashboard");
 const input=z.object({groupId:uuid,quizId:uuid,title:z.string().trim().min(3).max(120),instructions:z.string().trim().max(500),dueAt:z.string()}).safeParse(Object.fromEntries(form));
 if(!input.success)return {error:"Lengkapi kelas, paket, judul, dan tenggat tugas."};
 const {groupId,quizId,title,instructions}=input.data;
 const dueAt=parseWibDate(input.data.dueAt);
 if(!dueAt||dueAt<=new Date()||dueAt.getTime()>Date.now()+366*86400000)return {error:"Pilih tenggat WIB di masa depan, maksimal satu tahun."};
 let id:string|null;
 try{
 id=await prisma.$transaction(async tx=>{
  const scope=await getCurriculumScope(tx,teacher,true);
  await tx.$queryRaw`SELECT id FROM study_groups WHERE id=${groupId}::uuid AND teacher_id=${teacher.id}::uuid FOR UPDATE`;
  const group=await tx.studyGroup.findFirst({where:{id:groupId,teacherId:teacher.id,teacher:{role:"TEACHER",disabledAt:null}},include:{members:{where:{assignment:{student:{role:"STUDENT",disabledAt:null}}},select:{studentId:true}}}});
  if(!group||!group.members.length)return null;
  await tx.$queryRaw`SELECT id FROM quizzes WHERE id=${quizId}::uuid FOR SHARE`;
  const quiz=await tx.quiz.findFirst({where:{id:quizId,type:"PRACTICE",status:"PUBLISHED",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}}},include:{quizQuestions:{orderBy:{sortOrder:"asc"},include:{question:{include:{options:{orderBy:{sortOrder:"asc"}}}}}}}});
  if(!quiz||!permitsSubject(scope,quiz.subjectId)||!quiz.quizQuestions.length||quiz.quizQuestions.length>500||dueAt<=new Date())return null;
  const snapshot=snapshotSchema.parse({title,slug:quiz.slug,passingScore:quiz.passingScore,type:"PRACTICE",questions:quiz.quizQuestions.map(({question:q})=>({id:q.id,content:q.content,imageUrl:q.imageUrl,questionType:q.questionType,correctAnswer:q.correctAnswer,explanation:q.explanation,options:q.options.map(o=>({label:o.label,content:o.content}))}))});
  const task=await tx.learningTask.create({data:{teacherId:teacher.id,groupId,quizId,title,instructions,dueAt,snapshot,questionCount:snapshot.questions.length,recipients:{create:group.members.map(m=>({assignment:{connect:{teacherId_studentId:{teacherId:teacher.id,studentId:m.studentId}}}}))}}});
  await tx.notification.createMany({data:group.members.map(m=>({userId:m.studentId,title:"Tugas baru: "+title,body:group.name+" · "+teacher.name,href:"/tugas/"+task.id}))});
  await tx.auditLog.create({data:{actorId:teacher.id,action:"TASK_CREATE",resourceId:task.id}});
  return task.id;
 });
 }catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&["P2002","P2003"].includes(e.code))return {error:"Keanggotaan kelas atau paket berubah. Muat ulang dan periksa kembali."};throw e;}
 if(!id)return {error:"Pastikan kelas berisi siswa aktif, paket latihan sudah terbit, dan tenggat masih berlaku."};
 revalidatePath("/","layout");redirect("/guru/tugas/"+id+"?message="+encodeURIComponent("Tugas terkirim ke seluruh anggota aktif."));
}
export async function cancelTask(form:FormData){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const id=uuid.safeParse(form.get("id"));if(!id.success)redirect("/guru/tugas");
 const cancelled=await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT id FROM learning_tasks WHERE id=${id.data}::uuid AND teacher_id=${user.id}::uuid FOR UPDATE`;
  const task=await tx.learningTask.findFirst({where:{id:id.data,teacherId:user.id,cancelledAt:null,dueAt:{gt:new Date()},attempts:{none:{}}},include:{recipients:true}});
  if(!task)return false;
  await tx.learningTask.update({where:{id:task.id},data:{cancelledAt:new Date()}});
  await tx.notification.createMany({data:task.recipients.map(r=>({userId:r.studentId,title:"Tugas dibatalkan: "+task.title,body:"Guru membatalkan tugas sebelum ada yang mengerjakan.",href:"/tugas/"+task.id}))});
  await tx.auditLog.create({data:{actorId:user.id,action:"TASK_CANCEL",resourceId:task.id}});
  return true;
 });
 revalidatePath("/","layout");redirect("/guru/tugas/"+id.data+"?"+(cancelled?"message=Tugas+dibatalkan":"error=Tugas+tidak+dapat+dibatalkan+setelah+dimulai+atau+berakhir"));
}

export async function findTaskPackages(query:string){
 const teacher=await requireUser();if(teacher.role!=="TEACHER")redirect("/dashboard");
 const q=String(query??"").trim().slice(0,120);
 const scope=await getCurriculumScope(prisma,teacher);
 const where:Prisma.QuizWhereInput={...curriculumContentWhere(scope),status:"PUBLISHED",type:"PRACTICE",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}},...(q?{OR:[{title:{contains:q,mode:"insensitive"}},{subject:{name:{contains:q,mode:"insensitive"}}}]}:{})};
 const [rows,total]=await Promise.all([prisma.quiz.findMany({where,orderBy:[{title:"asc"},{id:"asc"}],take:60,select:{id:true,title:true,subject:{select:{name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}}},_count:{select:{quizQuestions:true}}}}),prisma.quiz.count({where})]);
 return {total,rows:rows.map(r=>({id:r.id,title:r.title,label:r.subject.educationLevel.name+" "+(r.subject.class?.name??"")+" · "+r.subject.name,count:r._count.quizQuestions}))};
}
