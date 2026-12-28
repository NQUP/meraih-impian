import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { saveAttemptAnswer } from "@/lib/attempts";
const bodySchema = z.object({questionId:z.string().uuid(),selectedLabel:z.string().min(1).max(10).nullable()});
export async function PUT(request: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({error:"Unauthorized"},{status:401});
  const {attemptId} = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(()=>null));
  if (!parsed.success || !z.string().uuid().safeParse(attemptId).success) return NextResponse.json({error:"Data tidak valid"},{status:400});
  const status = await saveAttemptAnswer(session.id,attemptId,parsed.data.questionId,parsed.data.selectedLabel);
  return NextResponse.json(status===200?{ok:true}:{error:status===410?"Waktu habis atau latihan selesai":"Jawaban tidak valid atau latihan tidak ditemukan"},{status});
}
