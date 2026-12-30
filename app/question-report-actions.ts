"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";
import { snapshotSchema } from "@/lib/quiz";
import { audit } from "@/lib/audit";

export async function reportQuestion(form:FormData){
  const user=await requireUser();
  const ids=z.object({attemptId:z.string().uuid(),questionId:z.string().uuid()}).safeParse(Object.fromEntries(form));
  if(!ids.success)redirect("/hasil");
  const {attemptId,questionId}=ids.data;
  const back=(message:string)=>redirect("/hasil/"+attemptId+"?report="+encodeURIComponent(message)+"#soal-"+questionId);
  const parsed=z.object({reason:z.enum(["QUESTION","ANSWER","EXPLANATION","IMAGE","OTHER"]),detail:z.string().trim().min(5).max(500)}).safeParse(Object.fromEntries(form));
  if(!parsed.success)return back("Isi alasan laporan minimal 5 karakter.");
  const attempt=await prisma.quizAttempt.findFirst({where:{id:attemptId,userId:user.id,status:"COMPLETED"},select:{snapshot:true,ranked:true,quiz:{select:{endsAt:true}}}});
  if(!attempt||(attempt.ranked&&attempt.quiz.endsAt&&attempt.quiz.endsAt>new Date()))redirect("/hasil");
  const snapshot=snapshotSchema.safeParse(attempt.snapshot);
  if(!snapshot.success||!snapshot.data.questions.some(q=>q.id===questionId))redirect("/hasil");
  if(!await allowRequest("question-report",user.id,12,3600000))return back("Terlalu banyak laporan. Coba kembali nanti.");
  await prisma.questionReport.createMany({data:[{attemptId,questionId,...parsed.data}],skipDuplicates:true});
  revalidatePath("/admin/laporan-soal");
  back("Laporan tercatat. Terima kasih sudah membantu memperbaiki kualitas soal.");
}

export async function resolveQuestionReport(form:FormData){
  const admin=await requireAdmin();
  const parsed=z.object({id:z.string().uuid(),resolution:z.string().trim().min(5).max(500)}).safeParse(Object.fromEntries(form));
  if(!parsed.success)redirect("/admin/laporan-soal?error=Catatan+penyelesaian+wajib+diisi");
  const updated=await prisma.questionReport.updateMany({where:{id:parsed.data.id,resolvedAt:null},data:{resolvedAt:new Date(),resolution:parsed.data.resolution}});
  if(updated.count)await audit(admin.id,"QUESTION_REPORT_RESOLVE",parsed.data.id);
  redirect(updated.count?"/admin/laporan-soal?message=Laporan+ditandai+selesai":"/admin/laporan-soal?error=Laporan+sudah+diubah");
}
