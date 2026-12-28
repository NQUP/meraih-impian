"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, QuestionStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { clearSession, createSession, requireAdmin, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loginSchema, questionSchema, registerSchema } from "@/lib/validations";

function messagePath(path: string, message: string) {
  return `${path}?error=${encodeURIComponent(message)}`;
}

export async function registerAction(formData: FormData) {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(messagePath("/registrasi", parsed.error.issues[0]?.message ?? "Data tidak valid."));
  const data = parsed.data;
  const email = data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) redirect(messagePath("/registrasi", "Email sudah terdaftar."));
  if (data.classId) {
    const selectedClass = await prisma.class.findUnique({ where: { id: data.classId } });
    if (!selectedClass || (data.educationLevelId && selectedClass.educationLevelId !== data.educationLevelId)) {
      redirect(messagePath("/registrasi", "Kelas tidak sesuai dengan jenjang."));
    }
  }
  const user = await prisma.user.create({
    data: {
      name: data.name,
      email,
      passwordHash: await bcrypt.hash(data.password, 12),
      educationLevelId: data.educationLevelId || null,
      classId: data.classId || null,
    },
  });
  await createSession(user);
  redirect("/dashboard");
}

export async function loginAction(formData: FormData) {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(messagePath("/login", parsed.error.issues[0]?.message ?? "Data tidak valid."));
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    redirect(messagePath("/login", "Email atau kata sandi tidak sesuai."));
  }
  await createSession(user);
  redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/");
}

export async function startQuizAction(formData: FormData) {
  const { id: userId } = await requireUser();
  const quizId = String(formData.get("quizId") ?? "");
  const quiz = await prisma.quiz.findFirst({ where: { id: quizId, status: "PUBLISHED" } });
  if (!quiz) redirect("/bank-soal");
  const attempt = await prisma.quizAttempt.create({ data: { userId, quizId: quiz.id } });
  redirect(`/latihan/${quiz.slug}/kerjakan?attempt=${attempt.id}`);
}

export async function createLevelAction(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 50) redirect(messagePath("/admin", "Nama jenjang tidak valid."));
  if (await prisma.educationLevel.findUnique({ where: { name }, select: { id: true } })) {
    redirect(messagePath("/admin", "Nama jenjang sudah digunakan."));
  }
  await prisma.educationLevel.upsert({
    where: { name },
    update: {},
    create: { name, description: String(formData.get("description") ?? "").trim() || null, sortOrder: Number(formData.get("sortOrder") ?? 0) },
  });
  revalidatePath("/admin");
  adminRedirect("Jenjang berhasil ditambahkan.");
}

export async function createClassAction(formData: FormData) {
  await requireAdmin();
  const educationLevelId = String(formData.get("educationLevelId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!educationLevelId || !name) redirect(messagePath("/admin", "Data kelas belum lengkap."));
  if (await prisma.class.findUnique({ where: { educationLevelId_name: { educationLevelId, name } }, select: { id: true } })) {
    redirect(messagePath("/admin", "Nama kelas sudah ada pada jenjang tersebut."));
  }
  await prisma.class.upsert({
    where: { educationLevelId_name: { educationLevelId, name } },
    update: {},
    create: { educationLevelId, name, sortOrder: Number(formData.get("sortOrder") ?? 0) },
  });
  revalidatePath("/admin");
  adminRedirect("Kelas berhasil ditambahkan.");
}

export async function createSubjectAction(formData: FormData) {
  await requireAdmin();
  const educationLevelId = String(formData.get("educationLevelId") ?? "");
  const classId = String(formData.get("classId") ?? "") || null;
  const name = String(formData.get("name") ?? "").trim();
  if (!educationLevelId || !name) redirect(messagePath("/admin", "Data mata pelajaran belum lengkap."));
  if (classId) {
    const selectedClass = await prisma.class.findUnique({ where: { id: classId }, select: { educationLevelId: true } });
    if (!selectedClass || selectedClass.educationLevelId !== educationLevelId) redirect(messagePath("/admin", "Kelas tidak sesuai dengan jenjang."));
  }
  const existingSubject = await prisma.subject.findFirst({ where: { educationLevelId, classId, name } });
  if (!existingSubject) {
    await prisma.subject.create({ data: { educationLevelId, classId, name, description: String(formData.get("description") ?? "").trim() || null } });
  }
  revalidatePath("/admin");
  adminRedirect("Mata pelajaran berhasil ditambahkan.");
}

export async function createTopicAction(formData: FormData) {
  await requireAdmin();
  const subjectId = String(formData.get("subjectId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!subjectId || !name) redirect(messagePath("/admin", "Data topik belum lengkap."));
  if (await prisma.topic.findUnique({ where: { subjectId_name: { subjectId, name } }, select: { id: true } })) {
    redirect(messagePath("/admin", "Nama topik sudah ada pada mata pelajaran tersebut."));
  }
  await prisma.topic.upsert({
    where: { subjectId_name: { subjectId, name } },
    update: {},
    create: { subjectId, name, description: String(formData.get("description") ?? "").trim() || null },
  });
  revalidatePath("/admin");
  adminRedirect("Topik berhasil ditambahkan.");
}

export async function createQuestionAction(formData: FormData) {
  await requireAdmin();
  const parsed = questionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(messagePath("/admin", parsed.error.issues[0]?.message ?? "Soal tidak valid."));
  const input = parsed.data;
  const exists = await prisma.question.findUnique({ where: { code: input.code } });
  if (exists) redirect(messagePath("/admin", "Kode soal sudah digunakan."));
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId }, select: { educationLevelId: true, classId: true } });
  if (!subject) redirect(messagePath("/admin", "Mata pelajaran tidak ditemukan."));
  if (subject.educationLevelId !== input.educationLevelId) redirect(messagePath("/admin", "Mata pelajaran tidak sesuai dengan jenjang."));
  if (input.classId) {
    const selectedClass = await prisma.class.findUnique({ where: { id: input.classId }, select: { educationLevelId: true } });
    if (!selectedClass || selectedClass.educationLevelId !== input.educationLevelId) redirect(messagePath("/admin", "Kelas tidak sesuai dengan jenjang."));
  }
  if (input.classId && subject.classId && subject.classId !== input.classId) redirect(messagePath("/admin", "Mata pelajaran tidak sesuai dengan kelas."));
  if (input.topicId) {
    const topic = await prisma.topic.findUnique({ where: { id: input.topicId }, select: { subjectId: true } });
    if (!topic || topic.subjectId !== input.subjectId) redirect(messagePath("/admin", "Topik tidak sesuai dengan mata pelajaran."));
  }
  await prisma.question.create({
    data: {
      code: input.code,
      content: input.content,
      subjectId: input.subjectId,
      topicId: input.topicId || null,
      educationLevelId: input.educationLevelId,
      classId: input.classId || null,
      correctAnswer: input.correctAnswer,
      explanation: input.explanation,
      difficulty: input.difficulty,
      status: input.status as QuestionStatus,
      options: {
        create: ["A", "B", "C", "D"].map((label) => ({
          label,
          content: input[`option${label}` as "optionA" | "optionB" | "optionC" | "optionD"],
          isCorrect: label === input.correctAnswer,
          sortOrder: label.charCodeAt(0) - 64,
        })),
      },
    },
  });
  revalidatePath("/admin");
  revalidatePath("/bank-soal");
  redirect(`/admin?tab=questions&message=${encodeURIComponent("Soal berhasil ditambahkan.")}`);
}




const resourceSchema = z.object({
  resource: z.enum(["level", "class", "subject", "topic", "question", "quiz"]),
  id: z.string().uuid(),
});

function adminRedirect(message?: string): never {
  redirect(`/admin${message ? `?message=${encodeURIComponent(message)}` : ""}`);
}

function adminUsersRedirect(message: string, type: "error" | "message" = "message"): never {
  redirect(`/admin?tab=users&${type}=${encodeURIComponent(message)}`);
}

export async function updateLevelAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!z.string().uuid().safeParse(id).success || !name) adminRedirect("Data jenjang tidak valid.");
  const duplicate = await prisma.educationLevel.findFirst({ where: { name, id: { not: id } }, select: { id: true } });
  if (duplicate) adminRedirect("Nama jenjang sudah digunakan.");
  await prisma.educationLevel.update({ where: { id }, data: { name, description: String(formData.get("description") ?? "").trim() || null, sortOrder: Number(formData.get("sortOrder") ?? 0) } });
  revalidatePath("/"); revalidatePath("/admin"); adminRedirect("Jenjang berhasil diperbarui.");
}

export async function updateClassAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const educationLevelId = String(formData.get("educationLevelId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!z.string().uuid().safeParse(id).success || !z.string().uuid().safeParse(educationLevelId).success || !name) adminRedirect("Data kelas tidak valid.");
  const duplicate = await prisma.class.findFirst({ where: { educationLevelId, name, id: { not: id } }, select: { id: true } });
  if (duplicate) adminRedirect("Nama kelas sudah ada pada jenjang tersebut.");
  if (await prisma.subject.findFirst({ where: { classId: id, educationLevelId: { not: educationLevelId } }, select: { id: true } })) {
    adminRedirect("Kelas tidak dapat dipindahkan karena masih digunakan oleh mata pelajaran.");
  }
  await prisma.class.update({ where: { id }, data: { educationLevelId, name, sortOrder: Number(formData.get("sortOrder") ?? 0) } });
  revalidatePath("/kelas"); revalidatePath("/admin"); adminRedirect("Kelas berhasil diperbarui.");
}

export async function updateSubjectAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const educationLevelId = String(formData.get("educationLevelId") ?? "");
  const classId = String(formData.get("classId") ?? "") || null;
  const name = String(formData.get("name") ?? "").trim();
  if (!z.string().uuid().safeParse(id).success || !z.string().uuid().safeParse(educationLevelId).success || !name) adminRedirect("Data mata pelajaran tidak valid.");
  if (classId) {
    const selectedClass = await prisma.class.findUnique({ where: { id: classId }, select: { educationLevelId: true } });
    if (!selectedClass || selectedClass.educationLevelId !== educationLevelId) adminRedirect("Kelas tidak sesuai dengan jenjang.");
  }
  const duplicate = await prisma.subject.findFirst({ where: { educationLevelId, classId, name, id: { not: id } }, select: { id: true } });
  if (duplicate) adminRedirect("Nama mata pelajaran sudah ada pada jenjang dan kelas tersebut.");
  await prisma.subject.update({ where: { id }, data: { educationLevelId, classId, name, description: String(formData.get("description") ?? "").trim() || null } });
  revalidatePath("/mata-pelajaran"); revalidatePath("/admin"); adminRedirect("Mata pelajaran berhasil diperbarui.");
}

export async function updateTopicAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const subjectId = String(formData.get("subjectId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!z.string().uuid().safeParse(id).success || !z.string().uuid().safeParse(subjectId).success || !name) adminRedirect("Data topik tidak valid.");
  const duplicate = await prisma.topic.findFirst({ where: { subjectId, name, id: { not: id } }, select: { id: true } });
  if (duplicate) adminRedirect("Nama topik sudah ada pada mata pelajaran tersebut.");
  await prisma.topic.update({ where: { id }, data: { subjectId, name, description: String(formData.get("description") ?? "").trim() || null } });
  revalidatePath("/topik"); revalidatePath("/admin"); adminRedirect("Topik berhasil diperbarui.");
}

export async function updateQuestionAction(formData: FormData) {
  await requireAdmin();
  const questionId = String(formData.get("id") ?? "");
  if (!z.string().uuid().safeParse(questionId).success) adminRedirect("ID soal tidak valid.");
  const parsed = questionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) adminRedirect(parsed.error.issues[0]?.message ?? "Soal tidak valid.");
  const input = parsed.data;
  const duplicateCode = await prisma.question.findUnique({ where: { code: input.code }, select: { id: true } });
  if (duplicateCode && duplicateCode.id !== questionId) adminRedirect("Kode soal sudah digunakan.");
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId }, select: { educationLevelId: true, classId: true } });
  if (!subject) adminRedirect("Mata pelajaran tidak ditemukan.");
  if (subject.educationLevelId !== input.educationLevelId) adminRedirect("Mata pelajaran tidak sesuai dengan jenjang.");
  if (input.classId) {
    const selectedClass = await prisma.class.findUnique({ where: { id: input.classId }, select: { educationLevelId: true } });
    if (!selectedClass || selectedClass.educationLevelId !== input.educationLevelId) adminRedirect("Kelas tidak sesuai dengan jenjang.");
  }
  if (input.classId && subject.classId && subject.classId !== input.classId) adminRedirect("Mata pelajaran tidak sesuai dengan kelas.");
  if (input.topicId) {
    const topic = await prisma.topic.findUnique({ where: { id: input.topicId }, select: { subjectId: true } });
    if (!topic || topic.subjectId !== input.subjectId) adminRedirect("Topik tidak sesuai dengan mata pelajaran.");
  }
  await prisma.$transaction([
    prisma.question.update({ where: { id: questionId }, data: { code: input.code, content: input.content, subjectId: input.subjectId, topicId: input.topicId || null, educationLevelId: input.educationLevelId, classId: input.classId || null, correctAnswer: input.correctAnswer, explanation: input.explanation, difficulty: input.difficulty, status: input.status as QuestionStatus } }),
    prisma.questionOption.deleteMany({ where: { questionId } }),
    prisma.questionOption.createMany({ data: ["A", "B", "C", "D"].map((label) => ({ questionId, label, content: input[`option${label}` as "optionA" | "optionB" | "optionC" | "optionD"], isCorrect: label === input.correctAnswer, sortOrder: label.charCodeAt(0) - 64 })) }),
  ]);
  revalidatePath("/admin"); revalidatePath("/bank-soal"); adminRedirect("Soal dan pilihan jawaban berhasil diperbarui.");
}

export async function deleteResourceAction(formData: FormData) {
  await requireAdmin();
  const parsed = resourceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) adminRedirect("Data hapus tidak valid.");
  try {
    switch (parsed.data.resource) {
      case "level": await prisma.educationLevel.delete({ where: { id: parsed.data.id } }); break;
      case "class": await prisma.class.delete({ where: { id: parsed.data.id } }); break;
      case "subject": await prisma.subject.delete({ where: { id: parsed.data.id } }); break;
      case "topic": await prisma.topic.delete({ where: { id: parsed.data.id } }); break;
      case "question": await prisma.question.delete({ where: { id: parsed.data.id } }); break;
      case "quiz": await prisma.quiz.delete({ where: { id: parsed.data.id } }); break;
    }
  } catch {
    adminRedirect("Data tidak dapat dihapus karena masih dipakai oleh data lain. Hapus atau pindahkan relasinya terlebih dahulu.");
  }
  revalidatePath("/"); revalidatePath("/bank-soal"); revalidatePath("/admin"); adminRedirect("Data berhasil dihapus.");
}

const quizSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  title: z.string().trim().min(5).max(160),
  slug: z.string().trim().min(4).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug gunakan huruf kecil, angka, dan tanda hubung."),
  description: z.string().trim().max(1000).optional(),
  subjectId: z.string().uuid(),
  topicId: z.string().uuid().optional().or(z.literal("")),
  durationMinutes: z.coerce.number().int().min(1).max(300),
  passingScore: z.coerce.number().int().min(0).max(100),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  questionIds: z.array(z.string().uuid()).min(1, "Pilih minimal satu soal."),
});

export async function saveQuizAction(formData: FormData) {
  const admin = await requireAdmin();
  const raw = Object.fromEntries(formData);
  const questionIds = formData.getAll("questionIds").map(String);
  const parsed = quizSchema.safeParse({ ...raw, questionIds });
  if (!parsed.success) adminRedirect(parsed.error.issues[0]?.message ?? "Paket latihan tidak valid.");
  const input = parsed.data;
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId }, select: { id: true } });
  if (!subject) adminRedirect("Mata pelajaran tidak ditemukan.");
  if (input.topicId) {
    const topic = await prisma.topic.findUnique({ where: { id: input.topicId }, select: { subjectId: true } });
    if (!topic || topic.subjectId !== input.subjectId) adminRedirect("Topik tidak sesuai dengan mata pelajaran.");
  }
  const duplicateSlug = await prisma.quiz.findUnique({ where: { slug: input.slug }, select: { id: true } });
  if (duplicateSlug && duplicateSlug.id !== input.id) adminRedirect("Slug paket sudah digunakan.");
  const questions = await prisma.question.findMany({ where: { id: { in: input.questionIds }, status: "PUBLISHED" }, select: { id: true } });
  if (questions.length !== input.questionIds.length) adminRedirect("Semua soal paket harus berstatus Published.");
  const data = { title: input.title, slug: input.slug, description: input.description || null, subjectId: input.subjectId, topicId: input.topicId || null, durationMinutes: input.durationMinutes, passingScore: input.passingScore, status: input.status as "DRAFT" | "PUBLISHED", createdById: admin.id };
  const quiz = input.id ? await prisma.quiz.update({ where: { id: input.id }, data }) : await prisma.quiz.create({ data });
  await prisma.$transaction([prisma.quizQuestion.deleteMany({ where: { quizId: quiz.id } }), prisma.quizQuestion.createMany({ data: input.questionIds.map((questionId, index) => ({ quizId: quiz.id, questionId, sortOrder: index + 1 })) })]);
  revalidatePath("/bank-soal"); revalidatePath("/admin"); adminRedirect("Paket latihan berhasil disimpan.");
}

const userRoleSchema = z.enum(["STUDENT", "TEACHER", "ADMIN"]);

export async function updateQuizStatusAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!z.string().uuid().safeParse(id).success || !z.enum(["DRAFT", "PUBLISHED"]).safeParse(status).success) adminRedirect("Status paket tidak valid.");
  await prisma.quiz.update({ where: { id }, data: { status: status as "DRAFT" | "PUBLISHED" } });
  revalidatePath("/admin"); revalidatePath("/admin/paket"); revalidatePath("/bank-soal");
  adminRedirect("Status paket berhasil diperbarui.");
}

const adminUserSchema = registerSchema.extend({ role: userRoleSchema });
const adminUserUpdateSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(3, "Nama minimal 3 karakter.").max(120),
  email: z.string().trim().email("Email tidak valid.").max(255),
  password: z.string().max(100).optional().or(z.literal("")),
  role: userRoleSchema,
  educationLevelId: z.string().uuid().optional().or(z.literal("")),
  classId: z.string().uuid().optional().or(z.literal("")),
});

export async function updateUserRoleAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const parsedRole = userRoleSchema.safeParse(String(formData.get("role") ?? ""));
  if (!z.string().uuid().safeParse(id).success || !parsedRole.success) {
    adminUsersRedirect("Data pengguna tidak valid.", "error");
  }
  if (id === admin.id && parsedRole.data !== UserRole.ADMIN) {
    adminUsersRedirect("Akun admin aktif tidak dapat diturunkan perannya.", "error");
  }
  await prisma.user.update({ where: { id }, data: { role: parsedRole.data } });
  revalidatePath("/admin");
  adminUsersRedirect("Peran pengguna berhasil diperbarui.");
}

async function getUserEducationData(educationLevelId: string, classId: string) {
  const selectedClass = classId
    ? await prisma.class.findUnique({ where: { id: classId }, select: { educationLevelId: true } })
    : null;
  if (classId && !selectedClass) adminUsersRedirect("Kelas yang dipilih tidak ditemukan.", "error");
  if (selectedClass && educationLevelId && selectedClass.educationLevelId !== educationLevelId) {
    adminUsersRedirect("Kelas tidak sesuai dengan jenjang yang dipilih.", "error");
  }
  const resolvedLevelId = educationLevelId || selectedClass?.educationLevelId || null;
  if (resolvedLevelId && !(await prisma.educationLevel.findUnique({ where: { id: resolvedLevelId }, select: { id: true } }))) {
    adminUsersRedirect("Jenjang yang dipilih tidak ditemukan.", "error");
  }
  return { educationLevelId: resolvedLevelId, classId: classId || null };
}

export async function createAdminUserAction(formData: FormData) {
  await requireAdmin();
  const parsed = adminUserSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) adminUsersRedirect(parsed.error.issues[0]?.message ?? "Data pengguna tidak valid.", "error");
  const data = parsed.data;
  const email = data.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    adminUsersRedirect("Email sudah digunakan.", "error");
  }
  const education = await getUserEducationData(data.educationLevelId || "", data.classId || "");
  try {
    await prisma.user.create({
      data: {
        name: data.name,
        email,
        passwordHash: await bcrypt.hash(data.password, 12),
        role: data.role as UserRole,
        ...education,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      adminUsersRedirect("Email sudah digunakan.", "error");
    }
    throw error;
  }
  revalidatePath("/admin");
  adminUsersRedirect("Pengguna berhasil ditambahkan.");
}

export async function updateAdminUserAction(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = adminUserUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) adminUsersRedirect(parsed.error.issues[0]?.message ?? "Data pengguna tidak valid.", "error");
  const data = parsed.data;
  const email = data.email.toLowerCase();
  const existingEmail = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existingEmail && existingEmail.id !== data.id) adminUsersRedirect("Email sudah digunakan.", "error");
  if (data.id === admin.id && data.role !== UserRole.ADMIN) {
    adminUsersRedirect("Akun admin aktif tidak dapat diturunkan perannya.", "error");
  }
  const education = await getUserEducationData(data.educationLevelId || "", data.classId || "");
  const passwordHash = data.password ? await bcrypt.hash(data.password, 12) : undefined;
  try {
    const updatedUser = await prisma.user.update({
      where: { id: data.id },
      data: {
        name: data.name,
        email,
        role: data.role as UserRole,
        ...education,
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: { id: true, name: true, email: true, role: true },
    });
    if (updatedUser.id === admin.id) await createSession(updatedUser);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      adminUsersRedirect("Email sudah digunakan.", "error");
    }
    throw error;
  }
  revalidatePath("/admin");
  adminUsersRedirect("Data pengguna berhasil diperbarui.");
}

export async function deleteUserAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!z.string().uuid().safeParse(id).success) adminUsersRedirect("ID pengguna tidak valid.", "error");
  if (id === admin.id) adminUsersRedirect("Akun admin aktif tidak dapat dihapus.", "error");
  await prisma.user.delete({ where: { id } });
  revalidatePath("/admin");
  adminUsersRedirect("Pengguna berhasil dihapus.");
}