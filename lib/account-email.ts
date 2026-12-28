import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { tokenHash } from "@/lib/auth";

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM && process.env.APP_URL);
}

export async function issueAccountEmail(user:{id:string;email:string},purpose:"RESET"|"VERIFY") {
  if (!emailConfigured()) return false;
  const token=randomBytes(32).toString("base64url");
  const url=new URL(purpose==="RESET"?"/reset-password":"/verifikasi-email",process.env.APP_URL);
  if(process.env.NODE_ENV==="production"&&url.protocol!=="https:")throw new Error("APP_URL must use HTTPS");
  url.searchParams.set("token",token);
  await prisma.accountToken.create({data:{tokenHash:tokenHash(token),userId:user.id,purpose,expiresAt:new Date(Date.now()+(purpose==="RESET"?30*60000:24*3600000))}});
  const subject=purpose==="RESET"?"Atur ulang kata sandi Meraih Impian":"Verifikasi email Meraih Impian";
  const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.MAIL_FROM,to:[user.email],subject,text:`${subject}\n\nBuka tautan ini: ${url}\n\nJika bukan Anda, abaikan pesan ini.`}),signal:AbortSignal.timeout(10000)});
  if(!response.ok){await prisma.accountToken.deleteMany({where:{tokenHash:tokenHash(token)}});throw new Error("Email delivery failed");}
  return true;
}
