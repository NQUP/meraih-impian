import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import {sendTaskReminders} from "@/lib/task-reminders";
import { finishAttempt } from "@/lib/attempts";
export async function POST(req:Request){
 const secret=process.env.CRON_SECRET;const provided=req.headers.get("authorization")??"";
 if(!secret||secret.length<32)return new Response("Not configured",{status:503});
 const expected=Buffer.from("Bearer "+secret),actual=Buffer.from(provided);
 if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return new Response("Forbidden",{status:403});
 const now=new Date();
 const expired=await prisma.quizAttempt.findMany({where:{status:"IN_PROGRESS",expiresAt:{lte:now}},select:{id:true,userId:true},take:100,orderBy:{expiresAt:"asc"}});
 for(const a of expired)await finishAttempt(a.userId,a.id,[]);
 const result=await prisma.$transaction([prisma.authSession.deleteMany({where:{expiresAt:{lt:now}}}),prisma.rateLimit.deleteMany({where:{expiresAt:{lt:now}}}),prisma.accountToken.deleteMany({where:{expiresAt:{lt:now}}})]);
 const reminders=await prisma.$transaction(tx=>sendTaskReminders(tx,now));
 return Response.json({reminders,processed:expired.length,sessions:result[0].count,limits:result[1].count,tokens:result[2].count});
}
