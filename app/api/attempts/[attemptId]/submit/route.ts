import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({ answers: z.array(z.object({ questionId: z.string().uuid(), selectedLabel: z.string().max(10) })) });

export async function POST(request: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  const { attemptId } = await params;
  const attempt = await prisma.quizAttempt.findFirst({ where: { id: attemptId, userId: session.id, status: "IN_PROGRESS" }, include: { quiz: { include: { quizQuestions: { include: { question: { include: { options: true } } } } } } } });
  if (!attempt) return NextResponse.json({ error: "Latihan tidak ditemukan" }, { status: 404 });
  if (attempt.startedAt.getTime() + attempt.quiz.durationMinutes * 60_000 + 5_000 <= Date.now()) {
    return NextResponse.json({ error: "Waktu latihan telah habis" }, { status: 410 });
  }
  const permitted = new Map(attempt.quiz.quizQuestions.map((item) => [item.questionId, item.question]));
  const selected = new Map(parsed.data.answers
    .filter((answer) => permitted.has(answer.questionId))
    .filter((answer) => permitted.get(answer.questionId)?.options.some((option) => option.label === answer.selectedLabel))
    .map((answer) => [answer.questionId, answer.selectedLabel]));
  const answerRows = [...permitted.entries()].map(([questionId, question]) => { const selectedLabel = selected.get(questionId) ?? null; return { attemptId, questionId, selectedLabel, isCorrect: selectedLabel ? selectedLabel === question.correctAnswer : false, timeSpentSeconds: 0 }; });
  const correctCount = answerRows.filter((answer) => answer.isCorrect).length;
  await prisma.$transaction([prisma.quizAnswer.deleteMany({ where: { attemptId } }), prisma.quizAnswer.createMany({ data: answerRows }), prisma.quizAttempt.update({ where: { id: attempt.id }, data: { correctCount, totalCount: permitted.size, score: permitted.size ? (correctCount / permitted.size) * 100 : 0, status: "COMPLETED", completedAt: new Date() } })]);
  return NextResponse.json({ ok: true });
}