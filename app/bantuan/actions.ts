"use server";
import {requireUser,requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {z} from "zod";
import {allowRequest} from "@/lib/rate-limit";
import {modalFailure,modalSuccess,type ModalResult} from "@/lib/modal-result";
import {revalidatePath} from "next/cache";
export async function sendSupport(form:FormData):Promise<ModalResult>{
 const user=await requireUser();
 const d=z.object({category:z.enum(["ACCOUNT","LEARNING","TECHNICAL","OTHER"]),subject:z.string().trim().min(5).max(120),message:z.string().trim().min(10).max(2000)}).safeParse(Object.fromEntries(form));
 if(!d.success)return modalFailure("Lengkapi kategori, judul, dan pesan.");
 if(!await allowRequest("support",user.id,5,3600000))return modalFailure("Terlalu banyak laporan. Coba lagi nanti.");
 await prisma.supportTicket.create({data:{userId:user.id,...d.data}});
 revalidatePath("/bantuan");revalidatePath("/admin/bantuan");return modalSuccess("Pesan dikirim ke Admin. Pantau jawabannya di Pusat bantuan.");
}
export async function resolveSupport(form:FormData):Promise<ModalResult>{
 const admin=await requireAdmin();
 const d=z.object({id:z.string().uuid(),resolution:z.string().trim().min(5).max(2000)}).safeParse(Object.fromEntries(form));
 if(!d.success)return modalFailure("Isi tanggapan minimal 5 karakter.");
 const ok=await prisma.$transaction(async tx=>{
  const {id,resolution}=d.data;
  const updated=await tx.supportTicket.updateMany({where:{id,resolvedAt:null},data:{resolution,resolvedAt:new Date()}});
  if(!updated.count)return false;
  const t=await tx.supportTicket.findUniqueOrThrow({where:{id},select:{userId:true,subject:true}});
  await tx.notification.create({data:{userId:t.userId,title:("Tanggapan bantuan: "+t.subject).slice(0,160),body:"Admin telah menanggapi laporanmu. Buka pusat bantuan untuk membaca tanggapan.",href:"/bantuan"}});
  await tx.auditLog.create({data:{actorId:admin.id,action:"SUPPORT_RESOLVE",resourceId:id}});
  return true;
 });
 revalidatePath("/bantuan");revalidatePath("/admin/bantuan");return ok?modalSuccess("Tanggapan berhasil dikirim."):modalFailure("Laporan sudah ditangani.");
}
