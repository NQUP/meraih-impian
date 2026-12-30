"use server";
import {redirect} from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {modalFailure,modalSuccess,type ModalResult} from "@/lib/modal-result";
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
async function mutateAssignment(form:FormData):Promise<ModalResult>{
 const admin=await requireAdmin();
 const parsed=z.object({teacherId:uuid,studentId:uuid,remove:z.literal("1").optional()}).safeParse(Object.fromEntries(form));
 if(!parsed.success)return modalFailure("Penugasan tidak valid.");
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
 return changed?modalSuccess(remove?"Penugasan siswa dihapus.":"Siswa berhasil ditambahkan."):modalFailure("Penugasan tidak valid. Periksa kembali status guru dan siswa.");
}


// Modal add uses a returned result; the existing SweetAlert delete form keeps its redirect contract.
export async function addAssignment(form:FormData):Promise<ModalResult>{
 form.delete("remove");
 return mutateAssignment(form);
}
export async function manageAssignment(form:FormData){
 const result=await mutateAssignment(form);
 const teacherId=uuid.safeParse(form.get("teacherId"));
 const path=teacherId.success?"/admin/pengguna/"+teacherId.data:"/admin/pengguna";
 redirect(path+"?"+new URLSearchParams(result.ok?{message:result.message}:{error:result.error}));
}
