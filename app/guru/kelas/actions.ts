"use server";
import {Prisma} from "@prisma/client";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
const uuid=z.string().uuid();
export async function saveGroup(form:FormData){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const input=z.object({id:uuid.or(z.literal("")).optional(),name:z.string().trim().min(3).max(80),students:z.array(uuid).max(100)}).safeParse({id:form.get("id")||"",name:form.get("name"),students:[...new Set(form.getAll("students"))]});
 const path=input.success&&input.data.id?"/guru/kelas/"+input.data.id+"?edit=1":"/guru/kelas?baru=1";
 const fail=(msg:string):never=>redirect(path+(path.includes("?")?"&":"?")+"error="+encodeURIComponent(msg));
 if(!input.success)return fail("Nama kelas 3–80 karakter; pilih maksimal 100 siswa.");
 const {id,name,students}=input.data;
 let result:string|null;
 try{
 result=await prisma.$transaction(async tx=>{
  // Serialize ownership/membership changes against the group and admin assignment changes.
  if(id)await tx.$queryRaw`SELECT id FROM study_groups WHERE id=${id}::uuid AND teacher_id=${user.id}::uuid FOR UPDATE`;
  const existing=id?await tx.studyGroup.findFirst({where:{id,teacherId:user.id}}):null;
  if(id&&!existing)return null;
  const allowed=await tx.teacherAssignment.count({where:{teacherId:user.id,studentId:{in:students},student:{role:"STUDENT",disabledAt:null}}});
  if(allowed!==students.length)return null;
  const group=existing?await tx.studyGroup.update({where:{id:existing.id},data:{name}}):await tx.studyGroup.create({data:{teacherId:user.id,name}});
  await tx.studyGroupMember.deleteMany({where:{groupId:group.id,studentId:{notIn:students}}});
  await tx.studyGroupMember.createMany({data:students.map(studentId=>({groupId:group.id,teacherId:user.id,studentId})),skipDuplicates:true});
  await tx.auditLog.create({data:{actorId:user.id,action:id?"GROUP_UPDATE":"GROUP_CREATE",resourceId:group.id}});
  return group.id;
 });
 }catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&["P2002","P2003"].includes(e.code))return fail("Nama kelas sudah digunakan atau daftar siswa berubah. Periksa kembali.");throw e;}
 if(!result)return fail("Kelas tidak ditemukan atau siswa bukan bimbinganmu.");
 revalidatePath("/guru/kelas");redirect("/guru/kelas/"+result+"?message="+encodeURIComponent("Kelas berhasil disimpan."));
}
