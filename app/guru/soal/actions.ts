"use server";
import { questionKey, questionOptions } from "@/lib/question-types";
import {Prisma} from "@prisma/client";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {nextQuestionCode} from "@/lib/question-code";
import {getCurriculumScope,permitsSubject,curriculumError} from "@/lib/teacher-curriculum";
import {applyQuestionBulk} from "@/lib/question-bulk-service";
import {questionSchema} from "@/lib/validations";
export async function saveTeacherQuestion(_state:{error:string},form:FormData):Promise<{error:string}>{
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const parsed=questionSchema.safeExtend({id:z.string().uuid().or(z.literal("")).optional(),status:z.enum(["DRAFT","PUBLISHED"])}).safeParse(Object.fromEntries(form));
 if(!parsed.success)return {error:parsed.error.issues[0]?.code==="custom"?parsed.error.issues[0].message:"Periksa jenjang, kelas, pelajaran, isi soal, jawaban, dan pembahasan."};
 const data=parsed.data;
 const file=form.get("image");let media:{mimeType:string;data:Uint8Array<ArrayBuffer>}|undefined;
 if(file instanceof File&&file.size){
  if(file.size>500000)return {error:"Gambar maksimal 500 KB."};
  const bytes=Buffer.from(await file.arrayBuffer());
  const mime=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?"image/png":bytes[0]===255&&bytes[1]===216&&bytes[2]===255?"image/jpeg":bytes.subarray(0,4).toString()==="RIFF"&&bytes.subarray(8,12).toString()==="WEBP"?"image/webp":null;
  if(!mime||file.type!==mime)return {error:"Gunakan gambar PNG, JPEG, atau WebP yang valid."};
  media={mimeType:mime,data:new Uint8Array(bytes)};
 }
 let saved:string|null;
 try{
 saved=await prisma.$transaction(async tx=>{
  const scope=await getCurriculumScope(tx,user,true);
  if(!permitsSubject(scope,data.subjectId))throw new Error(curriculumError);
  if(data.id)await tx.$queryRaw`SELECT id FROM questions WHERE id=${data.id}::uuid FOR UPDATE`;
  const prev=data.id?await tx.question.findFirst({where:{id:data.id,createdById:user.id},select:{id:true,imageUrl:true,updatedAt:true,reviewNote:true,subjectId:true,status:true}}):null;
  if(data.id&&(!prev||form.get("version")!==prev.updatedAt.toISOString()))return null;
  if(prev&&!permitsSubject(scope,prev.subjectId))throw new Error(curriculumError);
  // Changing subject or topic of an already-used question would invalidate existing packages.
  if(prev&&await tx.quizQuestion.count({where:{questionId:prev.id,quiz:{OR:[{subjectId:{not:data.subjectId}},{topicId:{not:null},NOT:{topicId:data.topicId||null}}]}}}))throw new Error("Lepaskan soal dari paket sebelum mengubah mata pelajaran atau topiknya.");
  const subject=await tx.subject.findFirst({where:{id:data.subjectId,educationLevelId:data.educationLevelId},select:{classId:true}});
  if(!subject||(subject.classId&&subject.classId!==data.classId))return null;
  if(data.classId&&!await tx.class.findFirst({where:{id:data.classId,educationLevelId:data.educationLevelId},select:{id:true}}))return null;
  if(data.topicId&&!await tx.topic.findFirst({where:{id:data.topicId,subjectId:data.subjectId},select:{id:true}}))return null;
  let imageUrl=form.get("removeImage")==="1"?null:prev?.imageUrl??null;
  if(media){const created=await tx.questionMedia.create({data:media,select:{id:true}});imageUrl="/api/media/"+created.id;}
  const values={content:data.content,educationLevelId:data.educationLevelId,classId:data.classId||null,subjectId:data.subjectId,topicId:data.topicId||null,difficulty:data.difficulty,semester:data.semester?Number(data.semester):null,curriculum:data.curriculum||null,questionType:data.questionType,correctAnswer:questionKey(data),explanation:data.explanation,status:data.status,imageUrl,reviewNote:data.status==="PUBLISHED"?null:prev?.reviewNote??null};
  const question=prev?await tx.question.update({where:{id:prev.id},data:values}):await tx.question.create({data:{...values,code:await nextQuestionCode(tx,data.educationLevelId),createdById:user.id}});
  if(prev)await tx.questionOption.deleteMany({where:{questionId:prev.id}});
  const options=questionOptions(data);if(options.length)await tx.questionOption.createMany({data:options.map(o=>({...o,questionId:question.id}))});
  await tx.auditLog.create({data:{actorId:user.id,action:prev?"QUESTION_UPDATE":"QUESTION_CREATE",resourceId:question.id}});
  return question.id;
 });
 }catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2002")return {error:"Kode otomatis berbenturan. Coba simpan kembali."};if(e instanceof Error&&(e.message===curriculumError||e.message.startsWith("Lepaskan soal")))return {error:e.message};throw e;}
 if(!saved)return {error:"Data terkait atau versi soal berubah. Periksa jenjang/kelas/pelajaran atau muat ulang sebelum menyimpan."};
 revalidatePath("/guru");revalidatePath("/bank-soal");revalidatePath("/tryout");revalidatePath("/admin");revalidatePath("/latihan/acak");redirect("/guru/soal?"+(!data.id?"draftSaved=1&":"")+"message="+encodeURIComponent(data.status==="PUBLISHED"?"Soal berhasil disimpan dan diterbitkan.":"Draf soal disimpan."));
}


export async function deleteTeacherQuestion(form:FormData){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const parsed=z.object({id:z.string().uuid(),version:z.string().datetime()}).safeParse(Object.fromEntries(form));
 if(!parsed.success)redirect("/guru/soal?error=Data+soal+tidak+valid");
 let result;
 try{result=await applyQuestionBulk(prisma,user,{scope:"teacher",filter:{q:"",subject:"",topic:"",status:"DRAFT"},action:"delete",entries:[[parsed.data.id,parsed.data.version]]});}
 catch{redirect("/guru/soal?error=Soal+tidak+dapat+dihapus");}
 revalidatePath("/guru/soal");
 redirect(result.changed?"/guru/soal?message=Soal+berhasil+dihapus":"/guru/soal?error=Soal+tidak+dapat+dihapus.+Pastikan+draf+belum+dipakai+dan+masih+dalam+penugasan.");
}
