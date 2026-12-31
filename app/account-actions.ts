"use server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser,tokenHash,createSession,currentSessionHash } from "@/lib/auth";
import { emailConfigured,issueAccountEmail } from "@/lib/account-email";
import { allowRequest } from "@/lib/rate-limit";
import {modalFailure,modalSuccess,type ModalResult} from "@/lib/modal-result";
const passwordSchema=z.string().min(8).max(72).refine(p=>Buffer.byteLength(p,"utf8")<=72);
const tokenSchema=z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export async function requestReset(form:FormData){
  const parsed=z.string().trim().email().max(255).safeParse(form.get("email"));
  if(parsed.success&&emailConfigured()&&await allowRequest("password-reset",parsed.data.toLowerCase(),3,3600000)){
    const user=await prisma.user.findUnique({where:{email:parsed.data.toLowerCase()},select:{id:true,email:true}});
    if(user)await issueAccountEmail(user,"RESET").catch(()=>false);
  }
  redirect("/lupa-password?sent=1");
}
export async function resetPassword(form:FormData){
  const parsed=z.object({token:tokenSchema,password:passwordSchema}).safeParse(Object.fromEntries(form));
  if(!parsed.success)redirect("/lupa-password?error=1");
  const hash=tokenHash(parsed.data.token);
  const changed=await prisma.$transaction(async tx=>{
    const token=await tx.accountToken.findUnique({where:{tokenHash:hash}});
    if(!token||token.purpose!=="RESET"||token.expiresAt<=new Date())return false;
    await tx.$queryRaw`SELECT id FROM users WHERE id=${token.userId}::uuid FOR UPDATE`;
    const consumed=await tx.accountToken.deleteMany({where:{tokenHash:hash,purpose:"RESET",expiresAt:{gt:new Date()}}});
    if(!consumed.count)return false;
    await tx.user.update({where:{id:token.userId},data:{passwordHash:await bcrypt.hash(parsed.data.password,12)}});
    await tx.authSession.deleteMany({where:{userId:token.userId}});
    await tx.accountToken.deleteMany({where:{userId:token.userId,purpose:"RESET"}});
    return true;
  });
  redirect(changed?"/login?message=Kata+sandi+berhasil+diperbarui":"/lupa-password?error=1");
}
export async function sendVerification(){
  const user=await requireUser();
  if(!user.emailVerifiedAt&&emailConfigured()&&await allowRequest("verify",user.id,3,3600000))await issueAccountEmail(user,"VERIFY").catch(()=>false);
  redirect("/profil?message=Permintaan+verifikasi+diproses");
}
export async function verifyEmail(form:FormData){
  const parsed=tokenSchema.safeParse(form.get("token"));
  if(!parsed.success)redirect("/verifikasi-email?error=1");
  const hash=tokenHash(parsed.data);
  const ok=await prisma.$transaction(async tx=>{
    const token=await tx.accountToken.findUnique({where:{tokenHash:hash}});
    if(!token||token.purpose!=="VERIFY"||token.expiresAt<=new Date())return false;
    await tx.$queryRaw`SELECT id FROM users WHERE id=${token.userId}::uuid FOR UPDATE`;
    const deleted=await tx.accountToken.deleteMany({where:{tokenHash:hash,purpose:"VERIFY",expiresAt:{gt:new Date()}}});
    if(!deleted.count)return false;
    await tx.user.update({where:{id:token.userId},data:{emailVerifiedAt:new Date()}});
    await tx.accountToken.deleteMany({where:{userId:token.userId,purpose:"VERIFY"}});
    return true;
  });
  redirect(ok?"/verifikasi-email?success=1":"/verifikasi-email?error=1");
}
export async function updateProfile(form:FormData){
  const user=await requireUser();
  if(user.role!=="STUDENT"){
    const name=z.string().trim().min(3).max(120).safeParse(form.get("name"));
    if(!name.success)redirect("/profil?error=Data+tidak+valid");
    await prisma.user.update({where:{id:user.id},data:{name:name.data}});
    revalidatePath("/","layout");
    redirect("/profil?message=Profil+tersimpan");
  }
  const schema=z.object({name:z.string().trim().min(3).max(120),dailyGoal:z.coerce.number().int().min(5).max(200),classId:z.string().uuid().or(z.literal("")),educationLevelId:z.string().uuid().or(z.literal(""))});
  const parsed=schema.safeParse(Object.fromEntries(form));
  if(!parsed.success)redirect("/profil?error=Data+tidak+valid");
  const data=parsed.data;
  const selected=data.classId?await prisma.class.findUnique({where:{id:data.classId}}):null;
  if(data.classId&&(!selected||(data.educationLevelId&&selected.educationLevelId!==data.educationLevelId)))redirect("/profil?error=Kelas+tidak+sesuai+jenjang");
  const level=selected?.educationLevelId||data.educationLevelId||null;
  if(level&&!await prisma.educationLevel.findUnique({where:{id:level}}))redirect("/profil?error=Jenjang+tidak+valid");
  await prisma.user.update({where:{id:user.id},data:{name:data.name,dailyGoal:data.dailyGoal,classId:data.classId||null,educationLevelId:level}});
  revalidatePath("/","layout");
  redirect("/profil?message=Profil+tersimpan");
}
export async function changePassword(form:FormData):Promise<ModalResult>{
  const user=await requireUser();
  const parsed=z.object({current:z.string().min(1).max(200),password:passwordSchema}).safeParse(Object.fromEntries(form));
  if(!parsed.success||!await allowRequest("change-password",user.id,5,900000))return modalFailure("Permintaan tidak valid atau terlalu banyak percobaan. Periksa kata sandi dan coba lagi.");
  const current=await prisma.user.findUniqueOrThrow({where:{id:user.id},select:{passwordHash:true}});
  if(!await bcrypt.compare(parsed.data.current,current.passwordHash))return modalFailure("Kata sandi lama tidak sesuai.");
  await prisma.$transaction([prisma.user.update({where:{id:user.id},data:{passwordHash:await bcrypt.hash(parsed.data.password,12)}}),prisma.authSession.deleteMany({where:{userId:user.id}}),prisma.accountToken.deleteMany({where:{userId:user.id,purpose:"RESET"}})]);
  await createSession(user);
  revalidatePath("/profil");return modalSuccess("Kata sandi berhasil diubah.");
}

export async function updateAvatar(form:FormData){
 const user=await requireUser();
 const file=form.get("avatar");
 if(!(file instanceof File)||!file.size||file.size>500000)redirect("/profil?error=Pilih+gambar+maksimal+500+KB");
 if(!await allowRequest("profile-avatar",user.id,10,3600000))redirect("/profil?error=Terlalu+banyak+unggahan");
 const bytes=Buffer.from(await file.arrayBuffer());
 const mime=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?"image/png":bytes[0]===255&&bytes[1]===216&&bytes[2]===255?"image/jpeg":bytes.subarray(0,4).toString()==="RIFF"&&bytes.subarray(8,12).toString()==="WEBP"?"image/webp":null;
 if(!mime||file.type!==mime)redirect("/profil?error=Format+foto+tidak+valid");
 await prisma.profileAvatar.upsert({where:{userId:user.id},create:{userId:user.id,mimeType:mime,data:new Uint8Array(bytes)},update:{mimeType:mime,data:new Uint8Array(bytes)}});
 revalidatePath("/","layout");redirect("/profil?message=Foto+profil+disimpan");
}
export async function removeAvatar(){
 const user=await requireUser();
 await prisma.profileAvatar.deleteMany({where:{userId:user.id}});
 revalidatePath("/","layout");redirect("/profil?message=Foto+profil+dihapus");
}


export async function revokeSessions(form:FormData){
 const user=await requireUser(),current=await currentSessionHash();
 if(!current)redirect("/profil?error=Sesi+tidak+valid");
 const target=String(form.get("session")??"");
 if(target!=="others"&&!/^[a-f0-9]{64}$/.test(target))redirect("/profil?error=Sesi+tidak+valid");
 await prisma.authSession.deleteMany({where:{userId:user.id,tokenHash:target==="others"?{not:current}:{equals:target,not:current}}});
 revalidatePath("/profil");redirect("/profil?message=Sesi+lain+berhasil+dikeluarkan");
}
