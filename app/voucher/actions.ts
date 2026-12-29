"use server";
import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser,requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";
import { parseWibDate } from "@/lib/tryout";
const codeSchema=z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{12,64}$/);
const hash=(code:string)=>createHash("sha256").update(code).digest("hex");
export async function createVoucher(form:FormData){
 const admin=await requireAdmin();
 const parsed=z.object({code:codeSchema,quizId:z.string().uuid(),expiry:z.string(),maxUses:z.coerce.number().int().min(1).max(1000)}).safeParse(Object.fromEntries(form));
 if(!parsed.success)redirect("/admin/voucher?error=Data+voucher+tidak+valid");
 const {code,quizId,expiry,maxUses}=parsed.data;
 const expiresAt=parseWibDate(expiry);
 if(!expiresAt||expiresAt<=new Date()||!await prisma.quiz.findFirst({where:{id:quizId,premium:true}}))redirect("/admin/voucher?error=Paket+atau+masa+berlaku+tidak+valid");
 try{
  await prisma.$transaction(async tx=>{
   const v=await tx.voucher.create({data:{codeHash:hash(code),quizId,expiresAt,maxUses}});
   await tx.auditLog.create({data:{actorId:admin.id,action:"VOUCHER_CREATE",resourceId:v.id}});
  });
 }catch{redirect("/admin/voucher?error=Voucher+gagal+dibuat+atau+kode+sudah+digunakan");}
 redirect("/admin/voucher?message=Voucher+dibuat");
}
export async function disableVoucher(form:FormData){
 const admin=await requireAdmin();const id=z.string().uuid().safeParse(form.get("id"));if(!id.success)return;
 await prisma.$transaction(async tx=>{
  await tx.voucher.update({where:{id:id.data},data:{disabledAt:new Date()}});
  await tx.auditLog.create({data:{actorId:admin.id,action:"VOUCHER_DISABLE",resourceId:id.data}});
 });
 redirect("/admin/voucher?message=Voucher+dinonaktifkan");
}
export async function redeemVoucher(form:FormData){
 const user=await requireUser();if(user.role!=="STUDENT")redirect("/voucher?error=Voucher+khusus+siswa");
 const parsed=codeSchema.safeParse(form.get("code"));
 if(!parsed.success||!await allowRequest("voucher-redeem",user.id,8,900000))redirect("/voucher?error=Kode+tidak+valid+atau+terlalu+banyak+percobaan");
 const result=await prisma.$transaction(async tx=>{
  const codeHash=hash(parsed.data);
  await tx.$queryRaw`SELECT id FROM vouchers WHERE code_hash=${codeHash} FOR UPDATE`;
  const v=await tx.voucher.findUnique({where:{codeHash},include:{quiz:{select:{premium:true,status:true,slug:true}}}});
  if(!v||v.disabledAt||v.expiresAt<=new Date()||!v.quiz.premium||v.quiz.status!=="PUBLISHED")return null;
  if(await tx.quizAccess.findUnique({where:{userId_quizId:{userId:user.id,quizId:v.quizId}}}))return v.quiz.slug;
  if(await tx.voucherRedemption.count({where:{voucherId:v.id}})>=v.maxUses)return null;
  // Prevent duplicate access from competing vouchers without consuming an extra redemption.
  const access=await tx.quizAccess.createMany({data:[{userId:user.id,quizId:v.quizId}],skipDuplicates:true});
  if(access.count)await tx.voucherRedemption.create({data:{voucherId:v.id,userId:user.id}});
  return v.quiz.slug;
 });
 if(!result)redirect("/voucher?error=Voucher+tidak+tersedia");
 redirect("/latihan/"+result);
}
