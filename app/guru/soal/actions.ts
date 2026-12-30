"use server";
import {Prisma} from "@prisma/client";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {notifyAdmins} from "@/lib/notify-admins";
import {questionSchema} from "@/lib/validations";
export async function saveTeacherQuestion(_state:{error:string},form:FormData):Promise<{error:string}>{
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const parsed=questionSchema.extend({id:z.string().uuid().or(z.literal("")).optional(),status:z.enum(["DRAFT","REVIEW"])}).safeParse(Object.fromEntries(form));
 if(!parsed.success)return {error:"Periksa kode, pilihan jenjang/kelas/pelajaran, isi soal, empat opsi, kunci, dan pembahasan."};
 const data=parsed.data;
 if(new Set([data.optionA,data.optionB,data.optionC,data.optionD].map(v=>v.toLowerCase())).size!==4)return {error:"Keempat opsi jawaban harus berbeda."};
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
  if(data.id)await tx.$queryRaw`SELECT id FROM questions WHERE id=${data.id}::uuid FOR UPDATE`;
  const prev=data.id?await tx.question.findFirst({where:{id:data.id,createdById:user.id,status:{not:"PUBLISHED"}},select:{id:true,imageUrl:true,updatedAt:true,reviewNote:true}}):null;
  if(data.id&&(!prev||form.get("version")!==prev.updatedAt.toISOString()))return null;
  const subject=await tx.subject.findFirst({where:{id:data.subjectId,educationLevelId:data.educationLevelId},select:{classId:true}});
  if(!subject||(subject.classId&&subject.classId!==data.classId))return null;
  if(data.classId&&!await tx.class.findFirst({where:{id:data.classId,educationLevelId:data.educationLevelId},select:{id:true}}))return null;
  if(data.topicId&&!await tx.topic.findFirst({where:{id:data.topicId,subjectId:data.subjectId},select:{id:true}}))return null;
  let imageUrl=form.get("removeImage")==="1"?null:prev?.imageUrl??null;
  if(media){const created=await tx.questionMedia.create({data:media,select:{id:true}});imageUrl="/api/media/"+created.id;}
  const values={code:data.code,content:data.content,educationLevelId:data.educationLevelId,classId:data.classId||null,subjectId:data.subjectId,topicId:data.topicId||null,difficulty:data.difficulty,semester:data.semester?Number(data.semester):null,curriculum:data.curriculum||null,correctAnswer:data.correctAnswer,explanation:data.explanation,status:data.status,imageUrl,reviewNote:data.status==="REVIEW"?null:prev?.reviewNote??null};
  const question=prev?await tx.question.update({where:{id:prev.id},data:values}):await tx.question.create({data:{...values,createdById:user.id}});
  if(prev)await tx.questionOption.deleteMany({where:{questionId:prev.id}});
  await tx.questionOption.createMany({data:(["A","B","C","D"] as const).map((l,i)=>({questionId:question.id,label:l,content:data["option"+l as "optionA"|"optionB"|"optionC"|"optionD"],sortOrder:i+1,isCorrect:l===data.correctAnswer}))});
  if(data.status==="REVIEW")await notifyAdmins(tx,"Soal menunggu review",question.code+" · "+user.name,"/admin/review");
  await tx.auditLog.create({data:{actorId:user.id,action:prev?"QUESTION_UPDATE":"QUESTION_CREATE",resourceId:question.id}});
  return question.id;
 });
 }catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2002")return {error:"Kode soal sudah digunakan. Gunakan kode lain."};throw e;}
 if(!saved)return {error:"Data terkait atau versi soal berubah. Periksa jenjang/kelas/pelajaran atau muat ulang sebelum menyimpan."};
 revalidatePath("/guru");redirect("/guru/soal?message="+encodeURIComponent(data.status==="REVIEW"?"Soal diajukan untuk review.":"Draf soal disimpan."));
}
