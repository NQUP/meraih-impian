"use server";
import {redirect} from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
const uuid=z.string().uuid();
export async function setUserDisabled(form:FormData){
 const admin=await requireAdmin();
 const data=z.object({id:uuid,disabled:z.enum(["true","false"])}).safeParse(Object.fromEntries(form));
 if(!data.success||data.data.id===admin.id)redirect("/admin/pengguna?error=Akun+tidak+dapat+diubah");
 const {id,disabled}=data.data;
 await prisma.$transaction(async tx=>{
  await tx.user.update({where:{id},data:{disabledAt:disabled==="true"?new Date():null}});
  await tx.authSession.deleteMany({where:{userId:id}});
  await tx.accountToken.deleteMany({where:{userId:id}});
  await tx.auditLog.create({data:{actorId:admin.id,action:disabled==="true"?"USER_DISABLE":"USER_ENABLE",resourceId:id}});
 });
 revalidatePath("/admin/pengguna/"+id);
 redirect("/admin/pengguna/"+id+"?message="+encodeURIComponent(disabled==="true"?"Akun dinonaktifkan.":"Akun diaktifkan."));
}
export async function manageAssignment(form:FormData){
 const admin=await requireAdmin();
 const parsed=z.object({teacherId:uuid,studentId:uuid,remove:z.literal("1").optional()}).safeParse(Object.fromEntries(form));
 if(!parsed.success)redirect("/admin/pengguna?error=Penugasan+tidak+valid");
 const {teacherId,studentId,remove}=parsed.data;
 const changed=await prisma.$transaction(async tx=>{
  if(remove)await tx.teacherAssignment.deleteMany({where:{teacherId,studentId}});
  else{
   const [teacher,student]=await Promise.all([tx.user.findFirst({where:{id:teacherId,role:"TEACHER",disabledAt:null}}),tx.user.findFirst({where:{id:studentId,role:"STUDENT",disabledAt:null}})]);
   if(!teacher||!student)return false;
   await tx.teacherAssignment.upsert({where:{teacherId_studentId:{teacherId,studentId}},create:{teacherId,studentId},update:{}});
  }
  await tx.auditLog.create({data:{actorId:admin.id,action:remove?"ASSIGNMENT_REMOVE":"ASSIGNMENT_CREATE",resourceId:studentId}});
  return true;
 });
 revalidatePath("/admin/pengguna/"+teacherId);
 redirect("/admin/pengguna/"+teacherId+"?"+new URLSearchParams(changed?{message:remove?"Penugasan siswa dihapus.":"Siswa berhasil ditambahkan."}:{error:"Penugasan tidak valid."}));
}
