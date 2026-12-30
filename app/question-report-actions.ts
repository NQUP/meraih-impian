"use server";

import {modalFailure,modalSuccess,type ModalResult} from "@/lib/modal-result";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";
import { snapshotSchema } from "@/lib/quiz";
import { audit } from "@/lib/audit";

export async function reportQuestion(form:FormData):Promise<ModalResult>{
  const user=await requireUser();
  const ids=z.object({attemptId:z.string().uuid(),questionId:z.string().uuid()}).safeParse(Object.fromEntries(form));
  if(!ids.success)return modalFailure("Laporan tidak valid.");
  const {attemptId,questionId}=ids.data;
  const parsed=z.object({reason:z.enum(["QUESTION","ANSWER","EXPLANATION","IMAGE","OTHER"]),detail:z.string().trim().min(5).max(500)}).safeParse(Object.fromEntries(form));
  if(!parsed.success)return modalFailure("Isi alasan laporan minimal 5 karakter.");
  const attempt=await prisma.quizAttempt.findFirst({where:{id:attemptId,userId:user.id,status:"COMPLETED"},select:{snapshot:true,ranked:true,quiz:{select:{endsAt:true}}}});
  if(!attempt||(attempt.ranked&&attempt.quiz.endsAt&&attempt.quiz.endsAt>new Date()))return modalFailure("Soal atau sesi latihan tidak tersedia.");
  const snapshot=snapshotSchema.safeParse(attempt.snapshot);
  if(!snapshot.success||!snapshot.data.questions.some(q=>q.id===questionId))return modalFailure("Soal atau sesi latihan tidak tersedia.");
  if(!await allowRequest("question-report",user.id,12,3600000))return modalFailure("Terlalu banyak laporan. Coba kembali nanti.");
  await prisma.questionReport.createMany({data:[{attemptId,questionId,...parsed.data}],skipDuplicates:true});
  revalidatePath("/admin/laporan-soal");
  revalidatePath("/hasil/"+attemptId);
  return modalSuccess("Laporan tercatat. Terima kasih sudah membantu memperbaiki kualitas soal.");
}

export async function resolveQuestionReport(form:FormData):Promise<ModalResult>{
  const admin=await requireAdmin();
  const parsed=z.object({id:z.string().uuid(),resolution:z.string().trim().min(5).max(500)}).safeParse(Object.fromEntries(form));
  if(!parsed.success)return modalFailure("Catatan penyelesaian wajib diisi (5–500 karakter).");
  const updated=await prisma.questionReport.updateMany({where:{id:parsed.data.id,resolvedAt:null},data:{resolvedAt:new Date(),resolution:parsed.data.resolution}});
  if(updated.count)await audit(admin.id,"QUESTION_REPORT_RESOLVE",parsed.data.id);
  revalidatePath("/admin/laporan-soal");
  return updated.count?modalSuccess("Laporan ditandai selesai."):modalFailure("Laporan sudah diubah.");
}
