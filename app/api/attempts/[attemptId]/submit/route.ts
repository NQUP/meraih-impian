import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { finishAttempt } from "@/lib/attempts";
const schema = z.object({answers:z.array(z.object({questionId:z.string().uuid(),selectedLabel:z.string().max(200).nullable()})).max(500)});
export async function POST(request: Request,{params}:{params:Promise<{attemptId:string}>}) {
  const session=await getSession();
  if(!session)return NextResponse.json({error:"Unauthorized"},{status:401});
  const {attemptId}=await params;
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success||!z.string().uuid().safeParse(attemptId).success)return NextResponse.json({error:"Data tidak valid"},{status:400});
  const status=await finishAttempt(session.id,attemptId,parsed.data.answers);
  return NextResponse.json(status===200?{ok:true}:{error:status===400?"Jawaban tidak valid":"Latihan tidak ditemukan"},{status});
}
