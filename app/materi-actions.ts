"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";

const materialInput = z.object({
  id: z.string().uuid().or(z.literal("")).optional(),
  topicId: z.string().uuid(),
  title: z.string().trim().min(5).max(160),
  summary: z.string().trim().min(10).max(500),
  content: z.string().trim().min(30).max(30000),
  example: z.string().trim().min(10).max(10000),
  status: z.enum(["DRAFT", "REVIEW", "PUBLISHED"]),
  reviewNote: z.string().trim().max(500).optional(),
});

export async function saveMaterial(form: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN" && user.role !== "TEACHER") redirect("/dashboard");
  const teacher = user.role === "TEACHER";
  const path = teacher ? "/guru/materi" : "/admin/materi";
  const fail = (message: string): never => redirect(path + "?error=" + encodeURIComponent(message));
  const parsed = materialInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("Periksa judul, topik, ringkasan, isi, dan contoh soal.");
  const { id, topicId, title, summary, content, example, status, reviewNote } = parsed.data;
  const topic = await prisma.topic.findUnique({ where: { id: topicId }, select: { id: true } });
  if (!topic) return fail("Topik tidak ditemukan.");
  const nextStatus = teacher ? "REVIEW" : status;
  const data = { topicId, title, summary, content, example, status: nextStatus, reviewNote: nextStatus === "DRAFT" && !teacher ? reviewNote || null : null } as const;
  let saved: string | null;
  try {
    saved = await prisma.$transaction(async tx => {
      if (id) {
        await tx.$queryRaw`SELECT id FROM learning_materials WHERE id=${id}::uuid FOR UPDATE`;
        const previous = await tx.learningMaterial.findUnique({ where: { id } });
        if (!previous || (teacher && (previous.authorId !== user.id || previous.status === "PUBLISHED"))) return null;
        const material = await tx.learningMaterial.update({ where: { id }, data });
        return material.id;
      }
      const material = await tx.learningMaterial.create({ data: { ...data, authorId: user.id } });
      return material.id;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("Topik sudah memiliki materi. Pilih topik lain.");
    throw error;
  }
  if (!saved) return fail("Materi tidak dapat diubah.");
  await audit(user.id, "MATERIAL_SAVE", saved);
  revalidatePath("/materi");
  revalidatePath("/materi/" + saved);
  redirect(path + "?edit=" + saved + "&message=" + encodeURIComponent(teacher ? "Materi dikirim untuk review." : "Materi berhasil disimpan."));
}
