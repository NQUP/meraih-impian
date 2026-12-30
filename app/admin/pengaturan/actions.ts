"use server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { allowRequest } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {modalFailure,modalSuccess,type ModalResult} from "@/lib/modal-result";
export async function saveSiteSettings(form:FormData){
 const admin=await requireAdmin();
 const parsed=z.object({announcement:z.string().trim().max(240),supportEmail:z.string().trim().max(255).email().or(z.literal(""))}).safeParse(Object.fromEntries(form));
 if(!parsed.success)redirect("/admin/pengaturan?error=Data+tidak+valid");
 const data={announcement:parsed.data.announcement||null,supportEmail:parsed.data.supportEmail||null};
 await prisma.$transaction([prisma.siteSetting.upsert({where:{id:"main"},update:data,create:{id:"main",...data}}),prisma.auditLog.create({data:{actorId:admin.id,action:"SITE_SETTINGS_UPDATE"}})]);
 redirect("/admin/pengaturan?success=1");
}

export async function sendAnnouncement(form:FormData):Promise<ModalResult>{
 const admin=await requireAdmin();
 const parsed=z.object({audience:z.enum(["TEACHER","STUDENT","ALL"]),title:z.string().trim().min(3).max(160),body:z.string().trim().min(5).max(500),confirm:z.literal("yes")}).safeParse(Object.fromEntries(form));
 if(!parsed.success)return modalFailure("Lengkapi pengumuman dan konfirmasi penerima.");
 if(!await allowRequest("admin-announcement",admin.id,3,3600000))return modalFailure("Maksimal 3 pengumuman per jam.");
 const {audience,title,body}=parsed.data;
 const count=await prisma.$transaction(async tx=>{
  const n=audience==="ALL"?await tx.$executeRaw`INSERT INTO notifications (id,user_id,title,body,href) SELECT gen_random_uuid(),id,${title},${body},'/notifikasi' FROM users WHERE disabled_at IS NULL AND role IN ('TEACHER','STUDENT')`:await tx.$executeRaw`INSERT INTO notifications (id,user_id,title,body,href) SELECT gen_random_uuid(),id,${title},${body},'/notifikasi' FROM users WHERE disabled_at IS NULL AND role=${audience}::"UserRole"`;
  await tx.auditLog.create({data:{actorId:admin.id,action:"ANNOUNCEMENT_SEND",resourceId:audience+":"+n}});
  return n;
 });
 revalidatePath("/","layout");return modalSuccess("Pengumuman dikirim ke "+count+" akun aktif.");
}
