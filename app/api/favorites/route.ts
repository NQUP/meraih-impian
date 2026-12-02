import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ questionId: z.string().uuid() });

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  const question = await prisma.question.findFirst({ where: { id: parsed.data.questionId, status: "PUBLISHED" } });
  if (!question) return NextResponse.json({ error: "Soal tidak ditemukan" }, { status: 404 });
  await prisma.favorite.upsert({ where: { userId_questionId: { userId: session.id, questionId: question.id } }, update: {}, create: { userId: session.id, questionId: question.id } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  await prisma.favorite.deleteMany({ where: { userId: session.id, questionId: parsed.data.questionId } });
  return NextResponse.json({ ok: true });
}

