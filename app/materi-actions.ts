"use server";

import {getCurriculumScope,permitsSubject,curriculumError} from "@/lib/teacher-curriculum";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyAdmins } from "@/lib/notify-admins";
import { audit } from "@/lib/audit";

const materialInput = z.object({
  id: z.string().uuid().or(z.literal("")).optional(),
  topicId: z.string().uuid(),
  title: z.string().trim().min(5).max(160),
  summary: z.string().trim().min(10).max(500),
  content: z.string().trim().min(30).max(30000),
  example: z.string().trim().min(10).max(10000),
  status: z.enum(["DRAFT", "REVIEW", "PUBLISHED"]),
  reviewNote: z.string().trim().max(500).optional(),
});

export async function saveMaterial(form: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN" && user.role !== "TEACHER") redirect("/dashboard");
  const teacher = user.role === "TEACHER";
  const path = teacher ? "/guru/materi" : "/admin/materi";
  const edit=z.string().uuid().safeParse(form.get("id"));
  const fail = (message: string): never => redirect(path + "?" + new URLSearchParams({...edit.success?{edit:edit.data}:{baru:"1"},error:message}));
  const parsed = materialInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("Periksa judul, topik, ringkasan, isi, dan contoh soal.");
  const { id, topicId, title, summary, content, example, status, reviewNote } = parsed.data;
  const topic = await prisma.topic.findUnique({ where: { id: topicId }, select: { id: true,subjectId:true } });
  if (!topic) return fail("Topik tidak ditemukan.");
  const nextStatus = status;
  if(teacher&&status==="REVIEW")return fail("Pilih draf atau terbitkan materi.");
  const data = { topicId, title, summary, content, example, status: nextStatus, reviewNote: nextStatus === "DRAFT" && !teacher ? reviewNote || null : null } as const;
  let saved: string | null;
  try {
    saved = await prisma.$transaction(async tx => {
      const scope=await getCurriculumScope(tx,user,true);
      if(!permitsSubject(scope,topic.subjectId))throw new Error(curriculumError);
      if (id) {
        await tx.$queryRaw`SELECT id FROM learning_materials WHERE id=${id}::uuid FOR UPDATE`;
        const previous = await tx.learningMaterial.findUnique({ where: { id },include:{topic:{select:{subjectId:true}}} });
        if (!previous || (teacher && (previous.authorId !== user.id || !permitsSubject(scope,previous.topic.subjectId)))) return null;
        const material = await tx.learningMaterial.update({ where: { id }, data });
        if(!teacher&&previous.authorId&&previous.status!==nextStatus&&(nextStatus==="PUBLISHED"||nextStatus==="DRAFT")){
          const author=await tx.user.findFirst({where:{id:previous.authorId,role:"TEACHER",disabledAt:null},select:{id:true}});
          if(author)await tx.notification.create({data:{userId:author.id,title:nextStatus==="PUBLISHED"?"Materi diterbitkan":"Materi perlu revisi",body:(nextStatus==="PUBLISHED"?title:reviewNote||title).slice(0,500),href:"/guru/materi?edit="+id}});
        }
        if(teacher&&nextStatus==="PUBLISHED"&&previous.status!=="PUBLISHED")await notifyAdmins(tx,"Materi baru diterbitkan",title+" · "+user.name,"/admin/materi");
        return material.id;
      }
      const material = await tx.learningMaterial.create({ data: { ...data, authorId: user.id } });
      if(teacher&&nextStatus==="PUBLISHED")await notifyAdmins(tx,"Materi baru diterbitkan",title+" · "+user.name,"/admin/materi");
      return material.id;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("Topik sudah memiliki materi. Pilih topik lain.");
    if(error instanceof Error&&error.message===curriculumError)return fail(curriculumError);
    throw error;
  }
  if (!saved) return fail("Materi tidak dapat diubah.");
  await audit(user.id, "MATERIAL_SAVE", saved);
  revalidatePath("/materi");
  revalidatePath("/materi/" + saved);
  redirect(path + "?edit=" + saved + "&message=" + encodeURIComponent(nextStatus==="PUBLISHED"?"Materi berhasil diterbitkan.":"Materi berhasil disimpan."));
}

export async function toggleMaterialProgress(form:FormData){
 const user=await requireUser();if(user.role!=="STUDENT")redirect("/dashboard");
 const id=z.string().uuid().safeParse(form.get("id"));if(!id.success)redirect("/materi");
 const material=await prisma.learningMaterial.findFirst({where:{id:id.data,status:"PUBLISHED"},select:{id:true}});
 if(!material)redirect("/materi");
 const complete=form.get("complete")==="1";
 if(complete)await prisma.materialProgress.upsert({where:{userId_materialId:{userId:user.id,materialId:id.data}},create:{userId:user.id,materialId:id.data},update:{}});
 else await prisma.materialProgress.deleteMany({where:{userId:user.id,materialId:id.data}});
 revalidatePath("/materi");revalidatePath("/materi/"+id.data);
}
