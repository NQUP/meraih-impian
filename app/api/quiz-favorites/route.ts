import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
const schema=z.object({quizId:z.string().uuid(),favorite:z.boolean()});
export async function PUT(request:Request){
 const user=await getSession();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Data tidak valid"},{status:400});
 const {quizId,favorite}=parsed.data;
 if(favorite){
  if(!await prisma.quiz.findFirst({where:{id:quizId,status:"PUBLISHED"}}))return NextResponse.json({error:"Paket tidak tersedia"},{status:404});
  await prisma.quizFavorite.upsert({where:{userId_quizId:{userId:user.id,quizId}},update:{},create:{userId:user.id,quizId}});
 }else await prisma.quizFavorite.deleteMany({where:{userId:user.id,quizId}});
 return NextResponse.json({favorite});
}
