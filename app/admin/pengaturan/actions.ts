"use server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { redirect } from "next/navigation";
export async function saveSiteSettings(form:FormData){
 const admin=await requireAdmin();
 const parsed=z.object({announcement:z.string().trim().max(240),supportEmail:z.string().trim().max(255).email().or(z.literal(""))}).safeParse(Object.fromEntries(form));
 if(!parsed.success)redirect("/admin/pengaturan?error=Data+tidak+valid");
 const data={announcement:parsed.data.announcement||null,supportEmail:parsed.data.supportEmail||null};
 await prisma.$transaction([prisma.siteSetting.upsert({where:{id:"main"},update:data,create:{id:"main",...data}}),prisma.auditLog.create({data:{actorId:admin.id,action:"SITE_SETTINGS_UPDATE"}})]);
 redirect("/admin/pengaturan?success=1");
}
