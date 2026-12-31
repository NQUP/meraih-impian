"use server";

import {Prisma} from "@prisma/client";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {revalidatePath} from "next/cache";
import {masterSchema,masterTabs} from "@/lib/master-data";
import {modalFailure,modalSuccess,type ModalResult} from "@/lib/modal-result";

class MasterError extends Error{}

export async function saveMaster(form:FormData):Promise<ModalResult>{
 const admin=await requireAdmin();
 const input=masterSchema.safeParse(Object.fromEntries(form));
 if(!input.success)return modalFailure(input.error.issues[0]?.message??"Data master tidak valid.");
 const d=input.data,id=d.id||undefined;
 try{
  await prisma.$transaction(async tx=>{
   // Lock concurrent hierarchy edits/duplicate checks. Also protects uniqueness for a subject with classId=null.
   await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(14628391)`;
   const name=d.name,description=d.description||null,except=id?{id:{not:id}}:{};
   switch(d.kind){
    case "level":{
     if(await tx.educationLevel.findFirst({where:{name,...except},select:{id:true}}))throw new MasterError("Nama jenjang sudah digunakan.");
     const data={name,description,sortOrder:d.sortOrder};
     if(id)await tx.educationLevel.update({where:{id},data});else await tx.educationLevel.create({data});
     break;
    }
    case "class":{
     const educationLevelId=d.educationLevelId;
     if(!await tx.educationLevel.findUnique({where:{id:educationLevelId},select:{id:true}}))throw new MasterError("Jenjang tidak ditemukan.");
     if(await tx.class.findFirst({where:{educationLevelId,name,...except},select:{id:true}}))throw new MasterError("Nama kelas sudah ada pada jenjang tersebut.");
     if(id)await tx.$queryRaw`SELECT id FROM classes WHERE id=${id}::uuid FOR UPDATE`;
     if(id&&await tx.class.findFirst({where:{id,educationLevelId:{not:educationLevelId},OR:[{subjects:{some:{}}},{questions:{some:{}}},{users:{some:{}}}]},select:{id:true}}))throw new MasterError("Kelas tidak dapat dipindahkan karena masih digunakan oleh data lain.");
     const data={educationLevelId,name,sortOrder:d.sortOrder};
     if(id)await tx.class.update({where:{id},data});else await tx.class.create({data});
     break;
    }
    case "subject":{
     const educationLevelId=d.educationLevelId,classId=d.classId||null;
     if(!await tx.educationLevel.findUnique({where:{id:educationLevelId},select:{id:true}}))throw new MasterError("Jenjang tidak ditemukan.");
     if(classId&&!await tx.class.findFirst({where:{id:classId,educationLevelId},select:{id:true}}))throw new MasterError("Kelas tidak sesuai dengan jenjang.");
     if(await tx.subject.findFirst({where:{educationLevelId,classId,name,...except},select:{id:true}}))throw new MasterError("Nama mata pelajaran sudah ada pada jenjang dan kelas tersebut.");
     if(id)await tx.$queryRaw`SELECT id FROM subjects WHERE id=${id}::uuid FOR UPDATE`;
     const previous=id?await tx.subject.findUnique({where:{id},select:{educationLevelId:true,classId:true}}):null;
     if(id&&previous&&(previous.educationLevelId!==educationLevelId||previous.classId!==classId)&&await tx.subject.findFirst({where:{id,OR:[{topics:{some:{}}},{questions:{some:{}}},{quizzes:{some:{}}},{teacherCurriculum:{some:{}}}]},select:{id:true}}))throw new MasterError("Mata pelajaran yang sudah digunakan tidak dapat dipindahkan ke jenjang atau kelas lain.");
     const data={educationLevelId,classId,name,description};
     if(id)await tx.subject.update({where:{id},data});else await tx.subject.create({data});
     break;
    }
    case "topic":{
     const subjectId=d.subjectId;
     if(!await tx.subject.findUnique({where:{id:subjectId},select:{id:true}}))throw new MasterError("Mata pelajaran tidak ditemukan.");
     if(await tx.topic.findFirst({where:{subjectId,name,...except},select:{id:true}}))throw new MasterError("Nama topik sudah ada pada mata pelajaran tersebut.");
     if(id)await tx.$queryRaw`SELECT id FROM topics WHERE id=${id}::uuid FOR UPDATE`;
     if(id&&await tx.topic.findFirst({where:{id,subjectId:{not:subjectId},OR:[{questions:{some:{}}},{quizzes:{some:{}}},{material:{isNot:null}}]},select:{id:true}}))throw new MasterError("Topik yang sudah digunakan tidak dapat dipindahkan ke mata pelajaran lain.");
     const data={subjectId,name,description};
     if(id)await tx.topic.update({where:{id},data});else await tx.topic.create({data});
     break;
    }
   }
   await tx.auditLog.create({data:{actorId:admin.id,action:(id?"UPDATE":"CREATE")+d.kind.toUpperCase(),resourceId:id}});
  });
 }catch(error){
  if(error instanceof MasterError)return modalFailure(error.message);
  if(error instanceof Prisma.PrismaClientKnownRequestError){
   if(error.code==="P2002")return modalFailure("Nama tersebut sudah digunakan.");
   if(error.code==="P2003"||error.code==="P2025")return modalFailure("Data terkait sudah berubah atau tidak ditemukan. Muat ulang halaman.");
  }
  throw error;
 }
 revalidatePath("/admin/master");
 revalidatePath("/admin");
 revalidatePath("/bank-soal");
 for(const path of ["/","/jenjang","/kelas","/mata-pelajaran","/topik"])revalidatePath(path);
 return modalSuccess(masterTabs[d.kind]+(id?" berhasil diperbarui.":" berhasil ditambahkan."));
}
