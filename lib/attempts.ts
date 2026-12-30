import "server-only";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { normalizeAnswer } from "@/lib/question-types";
import { snapshotSchema, scoreAnswers, isExpired } from "@/lib/quiz";

export async function saveAttemptAnswer(userId: string, attemptId: string, questionId: string, selectedLabel: string | null) {
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM quiz_attempts WHERE id = ${attemptId}::uuid AND user_id = ${userId}::uuid FOR UPDATE`;
    const attempt = await tx.quizAttempt.findFirst({ where:{id:attemptId,userId} });
    if (!attempt) return 404;
    if (attempt.status !== "IN_PROGRESS" || isExpired(attempt.expiresAt)) return 410;
    const snapshot = snapshotSchema.parse(attempt.snapshot);
    const question = snapshot.questions.find(q=>q.id===questionId);
    if (!question) return 400;
    const normalized=normalizeAnswer(question,selectedLabel);
    if(normalized===undefined)return 400;
    await tx.quizAnswer.upsert({ where:{attemptId_questionId:{attemptId,questionId}}, create:{attemptId,questionId,selectedLabel:normalized}, update:{selectedLabel:normalized} });
    return 200;
  });
}

export async function finishAttempt(userId: string, attemptId: string, incoming: {questionId:string; selectedLabel:string|null}[]) {
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM quiz_attempts WHERE id = ${attemptId}::uuid AND user_id = ${userId}::uuid FOR UPDATE`;
    const attempt = await tx.quizAttempt.findFirst({where:{id:attemptId,userId},include:{answers:true}});
    if (!attempt) return 404;
    if (attempt.status === "COMPLETED") return 200;
    const snapshot = snapshotSchema.parse(attempt.snapshot);
    const selected = new Map(attempt.answers.flatMap(a=>a.selectedLabel ? [[a.questionId,a.selectedLabel] as const] : []));
    // After time expires, only answers already accepted by the server count.
    if (!isExpired(attempt.expiresAt)) {
      for (const a of incoming) {
        const question = snapshot.questions.find(q=>q.id===a.questionId);
        if (!question) return 400;
        const value=normalizeAnswer(question,a.selectedLabel);
        if(value===undefined)return 400;
        if(value===null)selected.delete(a.questionId);else selected.set(a.questionId,value);
      }
    }
    const result = scoreAnswers(snapshot,selected);
    await tx.quizAnswer.deleteMany({where:{attemptId}});
    await tx.quizAnswer.createMany({data:result.rows.map(row=>({...row,attemptId}))});
    await tx.quizAttempt.update({where:{id:attemptId},data:{score:result.score,correctCount:result.correctCount,totalCount:result.totalCount,status:"COMPLETED",completedAt:attempt.expiresAt&&isExpired(attempt.expiresAt)?attempt.expiresAt:new Date()}});
    return 200;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

export async function finalizeExpiredAttempts(userId:string) {
 const expired=await prisma.quizAttempt.findMany({where:{userId,status:"IN_PROGRESS",expiresAt:{lte:new Date()}},select:{id:true},take:50});
 for(const attempt of expired)await finishAttempt(userId,attempt.id,[]);
}
