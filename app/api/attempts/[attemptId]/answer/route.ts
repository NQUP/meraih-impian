import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({ questionId: z.string().uuid(), selectedLabel: z.string().max(10).nullable() });

export async function PUT(request: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  const { attemptId } = await params;
  const attempt = await prisma.quizAttempt.findFirst({ where: { id: attemptId, userId: session.id, status: "IN_PROGRESS" }, include: { quiz: { include: { quizQuestions: { include: { question: { include: { options: true } } } } } } } });
  if (!attempt) return NextResponse.json({ error: "Latihan tidak ditemukan" }, { status: 404 });
  if (attempt.startedAt.getTime() + attempt.quiz.durationMinutes * 60_000 <= Date.now()) {
    return NextResponse.json({ error: "Waktu latihan telah habis" }, { status: 410 });
  }
  const question = attempt.quiz.quizQuestions.find((item) => item.questionId === parsed.data.questionId)?.question;
  if (!question) return NextResponse.json({ error: "Soal tidak ditemukan" }, { status: 404 });
  if (parsed.data.selectedLabel && !question.options.some((option) => option.label === parsed.data.selectedLabel)) {
    return NextResponse.json({ error: "Pilihan jawaban tidak valid" }, { status: 400 });
  }
  await prisma.quizAnswer.upsert({ where: { attemptId_questionId: { attemptId, questionId: question.id } }, update: { selectedLabel: parsed.data.selectedLabel, isCorrect: parsed.data.selectedLabel ? parsed.data.selectedLabel === question.correctAnswer : false }, create: { attemptId, questionId: question.id, selectedLabel: parsed.data.selectedLabel, isCorrect: parsed.data.selectedLabel ? parsed.data.selectedLabel === question.correctAnswer : false } });
  return NextResponse.json({ ok: true });
}