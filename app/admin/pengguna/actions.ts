"use server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
const uuid=z.string().uuid();
export async function setUserDisabled(form:FormData){
 const admin=await requireAdmin();
 const data=z.object({id:uuid,disabled:z.enum(["true","false"])}).safeParse(Object.fromEntries(form));
 if(!data.success||data.data.id===admin.id)return;
 const {id,disabled}=data.data;
 await prisma.$transaction(async tx=>{
  await tx.user.update({where:{id},data:{disabledAt:disabled==="true"?new Date():null}});
  await tx.authSession.deleteMany({where:{userId:id}});
  await tx.accountToken.deleteMany({where:{userId:id}});
  await tx.auditLog.create({data:{actorId:admin.id,action:disabled==="true"?"USER_DISABLE":"USER_ENABLE",resourceId:id}});
 });
 revalidatePath("/admin/pengguna/"+id);
}
export async function manageAssignment(form:FormData){
 const admin=await requireAdmin();
 const parsed=z.object({teacherId:uuid,studentId:uuid,remove:z.literal("1").optional()}).safeParse(Object.fromEntries(form));
 if(!parsed.success)return;
 const {teacherId,studentId,remove}=parsed.data;
 await prisma.$transaction(async tx=>{
  if(remove)await tx.teacherAssignment.deleteMany({where:{teacherId,studentId}});
  else{
   const [teacher,student]=await Promise.all([tx.user.findFirst({where:{id:teacherId,role:"TEACHER",disabledAt:null}}),tx.user.findFirst({where:{id:studentId,role:"STUDENT",disabledAt:null}})]);
   if(!teacher||!student)return;
   await tx.teacherAssignment.upsert({where:{teacherId_studentId:{teacherId,studentId}},create:{teacherId,studentId},update:{}});
  }
  await tx.auditLog.create({data:{actorId:admin.id,action:remove?"ASSIGNMENT_REMOVE":"ASSIGNMENT_CREATE",resourceId:studentId}});
 });
 revalidatePath("/admin/pengguna/"+teacherId);
}
