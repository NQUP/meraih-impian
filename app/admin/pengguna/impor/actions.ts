"use server";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {allowRequest} from "@/lib/rate-limit";
import {readRows} from "@/lib/workbook";
import {parseUserImport} from "@/lib/user-import";
import bcrypt from "bcryptjs";
import {Prisma} from "@prisma/client";
import {revalidatePath} from "next/cache";
import {modalFailure,modalSuccess,type ModalResult} from "@/lib/modal-result";
class ImportError extends Error{}
export async function importUsers(form:FormData):Promise<ModalResult>{
 const admin=await requireAdmin(),file=form.get("file"),mode=form.get("mode");
 if(!["users","assignments","curriculum"].includes(String(mode))||!(file instanceof File)||!file.size||file.size>500000||form.get("confirm")!=="yes")return modalFailure("Pilih template, file maksimal 500 KB, dan centang konfirmasi.");
 if(!await allowRequest("user-import",admin.id,5,3600000))return modalFailure("Batas impor sementara tercapai.");
 let rows:string[][];
 try{rows=await readRows(file);}catch{return modalFailure("File tidak dapat dibaca. Gunakan CSV UTF-8 atau XLSX tanpa rumus.");}
 try{
  if(mode==="users"){
   const input=parseUserImport("users",rows);
   const existing=await prisma.user.findMany({where:{email:{in:input.map(r=>r.email)}},select:{email:true}});
   if(existing.length)return modalFailure("Email pada baris "+(input.findIndex(r=>existing.some(e=>e.email===r.email))+2)+" sudah terdaftar. Tidak ada akun yang ditambahkan.");
   const data:Prisma.UserCreateManyInput[]=[];
   for(const [index,r] of input.entries()){
    const level=r.jenjang?await prisma.educationLevel.findUnique({where:{name:r.jenjang},select:{id:true}}):null;
    if(r.jenjang&&!level)throw new ImportError("Baris "+(index+2)+": jenjang tidak ditemukan.");
    const cls=r.kelas&&level?await prisma.class.findUnique({where:{educationLevelId_name:{educationLevelId:level.id,name:r.kelas}},select:{id:true}}):null;
    if(r.kelas&&!cls)throw new ImportError("Baris "+(index+2)+": kelas tidak ditemukan.");
    data.push({name:r.name,email:r.email,role:r.role,passwordHash:await bcrypt.hash(r.password,12),educationLevelId:level?.id??null,classId:cls?.id??null,teacherAllCurriculum:false});
   }
   await prisma.$transaction(async tx=>{await tx.user.createMany({data});await tx.auditLog.create({data:{actorId:admin.id,action:"USER_IMPORT_"+data.length}});});
  }else if(mode==="assignments"){
   const input=parseUserImport("assignments",rows);
   await prisma.$transaction(async tx=>{
    for(const [i,r] of input.entries()){
     const [teacher,student]=await Promise.all([tx.user.findFirst({where:{email:r.teacherEmail,role:"TEACHER",disabledAt:null},select:{id:true}}),tx.user.findFirst({where:{email:r.studentEmail,role:"STUDENT",disabledAt:null},select:{id:true}})]);
     if(!teacher||!student)throw new ImportError("Baris "+(i+2)+": guru atau siswa aktif tidak ditemukan.");
     // Serialize against role/scope edits.
     await tx.$queryRaw`SELECT id FROM users WHERE id IN (${teacher.id}::uuid,${student.id}::uuid) ORDER BY id FOR SHARE`;
     if(await tx.user.count({where:{OR:[{id:teacher.id,role:"TEACHER"},{id:student.id,role:"STUDENT"}],disabledAt:null}})!==2)throw new ImportError("Status akun berubah. Ulangi impor.");
     await tx.teacherAssignment.upsert({where:{teacherId_studentId:{teacherId:teacher.id,studentId:student.id}},create:{teacherId:teacher.id,studentId:student.id},update:{}});
    }
    await tx.auditLog.create({data:{actorId:admin.id,action:"ASSIGNMENT_IMPORT_"+input.length}});
   },{timeout:20000});
  }else{
   const input=parseUserImport("curriculum",rows);
   await prisma.$transaction(async tx=>{
    for(const [i,r] of input.entries()){
     const teacher=await tx.user.findFirst({where:{email:r.teacherEmail,role:"TEACHER",disabledAt:null},select:{id:true}});
     if(!teacher)throw new ImportError("Baris "+(i+2)+": guru aktif tidak ditemukan.");
     await tx.$queryRaw`SELECT id FROM users WHERE id=${teacher.id}::uuid FOR UPDATE`;
     if(!await tx.user.findFirst({where:{id:teacher.id,role:"TEACHER",disabledAt:null}}))throw new ImportError("Status guru berubah. Ulangi impor.");
     const subject=await tx.subject.findFirst({where:{name:r.mataPelajaran,educationLevel:{name:r.jenjang},class:r.kelas?{name:r.kelas}:null},select:{id:true}});
     if(!subject)throw new ImportError("Baris "+(i+2)+": mata pelajaran tidak ditemukan.");
     await tx.teacherCurriculum.upsert({where:{teacherId_subjectId:{teacherId:teacher.id,subjectId:subject.id}},create:{teacherId:teacher.id,subjectId:subject.id},update:{}});
    }
    await tx.auditLog.create({data:{actorId:admin.id,action:"CURRICULUM_IMPORT_"+input.length}});
   },{timeout:20000});
  }
 }catch(error){
  if(error instanceof Prisma.PrismaClientKnownRequestError)return modalFailure("Data bertabrakan atau berubah. Tidak ada perubahan sebagian yang disimpan.");
  if(error instanceof ImportError||error instanceof Error&&/^(Baris |Kolom |Isi )/.test(error.message))return modalFailure(error.message);
  throw error;
 }
 revalidatePath("/admin/pengguna");revalidatePath("/guru");
 return modalSuccess("Impor berhasil. "+(rows.length-1)+" baris diproses.");
}
