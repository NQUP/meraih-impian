"use server";

import { questionKey, questionOptions } from "@/lib/question-types";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, QuestionStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { clearSession, createSession, requireAdmin, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { snapshotSchema } from "@/lib/quiz";
import { tryoutWindowError, tryoutDeadline, parseWibDate } from "@/lib/tryout";
import { randomInt } from "node:crypto";
import { issueAccountEmail, emailConfigured } from "@/lib/account-email";
import { loginSchema, questionSchema, registerSchema } from "@/lib/validations";

function messagePath(path: string, message: string) {
  return `${path}?error=${encodeURIComponent(message)}`;
}

export async function registerAction(formData: FormData) {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(messagePath("/registrasi", parsed.error.issues[0]?.message ?? "Data tidak valid."));
  const data = parsed.data;
  const email = data.email.toLowerCase();
  if (!await allowRequest("register", email, 5, 3600000)) redirect(messagePath("/registrasi", "Terlalu banyak percobaan. Coba kembali nanti."));
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) redirect(messagePath("/registrasi", "Email sudah terdaftar."));
  let levelId = data.educationLevelId || null;
  if (levelId && !await prisma.educationLevel.findUnique({where:{id:levelId}})) redirect(messagePath("/registrasi","Jenjang tidak valid."));
  if (data.classId) {
    const selectedClass = await prisma.class.findUnique({ where: { id: data.classId } });
    if (!selectedClass || (data.educationLevelId && selectedClass.educationLevelId !== data.educationLevelId)) {
      redirect(messagePath("/registrasi", "Kelas tidak sesuai dengan jenjang."));
    }
    levelId = selectedClass.educationLevelId;
  }
  const user = await prisma.user.create({
    data: {
      name: data.name,
      email,
      passwordHash: await bcrypt.hash(data.password, 12),
      educationLevelId: levelId,
      classId: data.classId || null,
    },
  });
  await createSession(user);
  if (emailConfigured()) await issueAccountEmail(user,"VERIFY").catch(() => false);
  redirect("/dashboard");
}

export async function loginAction(formData: FormData) {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(messagePath("/login", parsed.error.issues[0]?.message ?? "Data tidak valid."));
  if (!await allowRequest("login", parsed.data.email.toLowerCase(), 8, 15 * 60000)) redirect(messagePath("/login", "Terlalu banyak percobaan. Coba lagi nanti."));
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || user.disabledAt || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    redirect(messagePath("/login", "Email atau kata sandi tidak sesuai."));
  }
  await createSession(user);
  redirect(user.role === "ADMIN" ? "/admin" : user.role==="TEACHER"?"/guru":"/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/");
}

function shuffled<T>(items:T[]):T[]{const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=randomInt(i+1);[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}

export async function startQuizAction(formData: FormData) {
  const { id: userId } = await requireUser();
  const quizId = String(formData.get("quizId") ?? "");
  if (!z.string().uuid().safeParse(quizId).success) redirect("/bank-soal");
  const attempt = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM quizzes WHERE id = ${quizId}::uuid FOR SHARE`;
    const quiz = await tx.quiz.findFirst({ where: { id: quizId, status: "PUBLISHED" }, include:{quizQuestions:{orderBy:{sortOrder:"asc"},include:{question:{include:{options:{orderBy:{sortOrder:"asc"}}}}}}} });
    if (!quiz) return null;
    const student = await tx.user.findUnique({where:{id:userId},select:{role:true,disabledAt:true}});
    if (!student || student.disabledAt || (quiz.type==="TRYOUT"&&student.role!=="STUDENT")) return null;
    const existing = await tx.quizAttempt.findFirst({where:{userId,quizId,taskId:null,status:"IN_PROGRESS"},orderBy:{createdAt:"desc"}});
    if (existing) return { id:existing.id, slug:quiz.slug };
    if (quiz.type==="TRYOUT" && tryoutWindowError(quiz, new Date())) return null;
    if (quiz.type==="TRYOUT" && quiz.maxAttempts && await tx.quizAttempt.count({where:{quizId,userId,ranked:true}}) >= quiz.maxAttempts) return null;
    if (!quiz.quizQuestions.length || quiz.quizQuestions.length > 500 || quiz.quizQuestions.some(r=>r.question.status!=="PUBLISHED")) return null;
    const snapshot = { title:quiz.title,slug:quiz.slug,passingScore:quiz.passingScore,type:quiz.type,questions:quiz.quizQuestions.map(({question:q})=>({id:q.id,content:q.content,imageUrl:q.imageUrl,questionType:q.questionType,correctAnswer:q.correctAnswer,explanation:q.explanation,options:q.options.map(o=>({label:o.label,content:o.content}))})) };
    if(quiz.type==="TRYOUT"){snapshot.questions=shuffled(snapshot.questions).map(q=>({...q,options:shuffled(q.options)}));}
    const created = await tx.quizAttempt.create({data:{userId,quizId,snapshot,expiresAt:quiz.type==="TRYOUT"?tryoutDeadline(quiz,new Date()):null,ranked:quiz.type==="TRYOUT"&&student.role==="STUDENT",totalCount:snapshot.questions.length,answers:{create:snapshot.questions.map(q=>({questionId:q.id}))}}});
    return {id:created.id,slug:quiz.slug};
  });
  if (!attempt) redirect(messagePath("/bank-soal","Paket belum siap."));
  redirect(`/latihan/${attempt.slug}/kerjakan?attempt=${attempt.id}`);
}

export async function createLevelAction(formData: FormData) {
  const admin=await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 50) masterRedirect("level", "Nama jenjang tidak valid.", "error");
  if (await prisma.educationLevel.findUnique({ where: { name }, select: { id: true } })) {
    masterRedirect("level", "Nama jenjang sudah digunakan.", "error");
  }
  await prisma.educationLevel.upsert({
    where: { name },
    update: {},
    create: { name, description: String(formData.get("description") ?? "").trim() || null, sortOrder: Number(formData.get("sortOrder") ?? 0) },
  });
  await audit(admin.id,"CREATELEVEL");
  revalidatePath("/admin");
  masterRedirect("level", "Jenjang berhasil ditambahkan.");
}

export async function createClassAction(formData: FormData) {
  const admin=await requireAdmin();
  const educationLevelId = String(formData.get("educationLevelId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!educationLevelId || !name) masterRedirect("class", "Data kelas belum lengkap.", "error");
  if (await prisma.class.findUnique({ where: { educationLevelId_name: { educationLevelId, name } }, select: { id: true } })) {
    masterRedirect("class", "Nama kelas sudah ada pada jenjang tersebut.", "error");
  }
  await prisma.class.upsert({
    where: { educationLevelId_name: { educationLevelId, name } },
    update: {},
    create: { educationLevelId, name, sortOrder: Number(formData.get("sortOrder") ?? 0) },
  });
  await audit(admin.id,"CREATECLASS");
  revalidatePath("/admin");
  masterRedirect("class", "Kelas berhasil ditambahkan.");
}

export async function createSubjectAction(formData: FormData) {
  const admin=await requireAdmin();
  const educationLevelId = String(formData.get("educationLevelId") ?? "");
  const classId = String(formData.get("classId") ?? "") || null;
  const name = String(formData.get("name") ?? "").trim();
  if (!educationLevelId || !name) masterRedirect("subject", "Data mata pelajaran belum lengkap.", "error");
  if (classId) {
    const selectedClass = await prisma.class.findUnique({ where: { id: classId }, select: { educationLevelId: true } });
    if (!selectedClass || selectedClass.educationLevelId !== educationLevelId) masterRedirect("subject", "Kelas tidak sesuai dengan jenjang.", "error");
  }
  const existingSubject = await prisma.subject.findFirst({ where: { educationLevelId, classId, name } });
  if (!existingSubject) {
    await prisma.subject.create({ data: { educationLevelId, classId, name, description: String(formData.get("description") ?? "").trim() || null } });
  }
  await audit(admin.id,"CREATESUBJECT");
  revalidatePath("/admin");
  masterRedirect("subject", "Mata pelajaran berhasil ditambahkan.");
}

export async function createTopicAction(formData: FormData) {
  const admin=await requireAdmin();
  const subjectId = String(formData.get("subjectId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!subjectId || !name) masterRedirect("topic", "Data topik belum lengkap.", "error");
  if (await prisma.topic.findUnique({ where: { subjectId_name: { subjectId, name } }, select: { id: true } })) {
    masterRedirect("topic", "Nama topik sudah ada pada mata pelajaran tersebut.", "error");
  }
  await prisma.topic.upsert({
    where: { subjectId_name: { subjectId, name } },
    update: {},
    create: { subjectId, name, description: String(formData.get("description") ?? "").trim() || null },
  });
  await audit(admin.id,"CREATETOPIC");
  revalidatePath("/admin");
  masterRedirect("topic", "Topik berhasil ditambahkan.");
}

export async function createQuestionAction(formData: FormData) {
  const admin = await requireUser();
  if(admin.role!=="ADMIN" && admin.role!=="TEACHER") redirect("/dashboard");
  const parsed = questionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(messagePath(admin.role==="TEACHER"?"/guru/soal":"/admin/soal/baru", parsed.error.issues[0]?.message ?? "Soal tidak valid."));
  const input = parsed.data;
  const exists = await prisma.question.findUnique({ where: { code: input.code } });
  if (exists) redirect(messagePath(admin.role==="TEACHER"?"/guru/soal":"/admin/soal/baru", "Kode soal sudah digunakan."));
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId }, select: { educationLevelId: true, classId: true } });
  if (!subject) redirect(messagePath(admin.role==="TEACHER"?"/guru/soal":"/admin/soal/baru", "Mata pelajaran tidak ditemukan."));
  if (subject.educationLevelId !== input.educationLevelId) redirect(messagePath(admin.role==="TEACHER"?"/guru/soal":"/admin/soal/baru", "Mata pelajaran tidak sesuai dengan jenjang."));
  if (input.classId) {
    const selectedClass = await prisma.class.findUnique({ where: { id: input.classId }, select: { educationLevelId: true } });
    if (!selectedClass || selectedClass.educationLevelId !== input.educationLevelId) redirect(messagePath(admin.role==="TEACHER"?"/guru/soal":"/admin/soal/baru", "Kelas tidak sesuai dengan jenjang."));
  }
  if (subject.classId && subject.classId !== input.classId) redirect(messagePath(admin.role==="TEACHER"?"/guru/soal":"/admin/soal/baru", "Mata pelajaran tidak sesuai dengan kelas."));
  if (input.topicId) {
    const topic = await prisma.topic.findUnique({ where: { id: input.topicId }, select: { subjectId: true } });
    if (!topic || topic.subjectId !== input.subjectId) redirect(messagePath(admin.role==="TEACHER"?"/guru/soal":"/admin/soal/baru", "Topik tidak sesuai dengan mata pelajaran."));
  }
  await prisma.question.create({
    data: {
      code: input.code,
      createdById: admin.id,
      imageUrl: input.imageUrl || null, curriculum:input.curriculum || null, semester:input.semester ? Number(input.semester) : null,
      content: input.content,
      subjectId: input.subjectId,
      topicId: input.topicId || null,
      educationLevelId: input.educationLevelId,
      classId: input.classId || null,
      questionType:input.questionType, correctAnswer: questionKey(input),
      explanation: input.explanation,
      difficulty: input.difficulty,
      status: admin.role==="TEACHER"?"REVIEW":input.status as QuestionStatus,
      options: {
        create: questionOptions(input),
      },
    },
  });
  await audit(admin.id,"QUESTION_CREATE",input.code);
  revalidatePath("/admin");
  revalidatePath("/bank-soal");
  if(admin.role==="TEACHER") redirect("/guru/soal?message=Soal+dikirim+untuk+review");
  redirect(`/admin/soal?message=${encodeURIComponent("Soal berhasil ditambahkan.")}`);
}




const resourceSchema = z.object({
  resource: z.enum(["level", "class", "subject", "topic", "question", "quiz"]),
  id: z.string().uuid(),
});

function adminRedirect(message?: string): never {
  redirect(`/admin${message ? `?message=${encodeURIComponent(message)}` : ""}`);
}

function masterRedirect(tab:string,message:string,type:"error"|"message"="message"):never {
  redirect("/admin/master?"+new URLSearchParams({tab,[type]:message}));
}
function adminUsersRedirect(message: string, type: "error" | "message" = "message"): never {
  redirect("/admin/pengguna?"+new URLSearchParams({[type]:message}));
}

export async function updateLevelAction(formData: FormData) {
  const admin=await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!z.string().uuid().safeParse(id).success || !name) masterRedirect("level", "Data jenjang tidak valid.", "error");
  const duplicate = await prisma.educationLevel.findFirst({ where: { name, id: { not: id } }, select: { id: true } });
  if (duplicate) masterRedirect("level", "Nama jenjang sudah digunakan.", "error");
  await prisma.educationLevel.update({ where: { id }, data: { name, description: String(formData.get("description") ?? "").trim() || null, sortOrder: Number(formData.get("sortOrder") ?? 0) } });
  await audit(admin.id,"UPDATELEVEL");
  revalidatePath("/"); revalidatePath("/admin"); masterRedirect("level", "Jenjang berhasil diperbarui.");
}

export async function updateClassAction(formData: FormData) {
  const admin=await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const educationLevelId = String(formData.get("educationLevelId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!z.string().uuid().safeParse(id).success || !z.string().uuid().safeParse(educationLevelId).success || !name) masterRedirect("class", "Data kelas tidak valid.", "error");
  const duplicate = await prisma.class.findFirst({ where: { educationLevelId, name, id: { not: id } }, select: { id: true } });
  if (duplicate) masterRedirect("class", "Nama kelas sudah ada pada jenjang tersebut.", "error");
  if (await prisma.subject.findFirst({ where: { classId: id, educationLevelId: { not: educationLevelId } }, select: { id: true } })) {
    masterRedirect("class", "Kelas tidak dapat dipindahkan karena masih digunakan oleh mata pelajaran.", "error");
  }
  await prisma.class.update({ where: { id }, data: { educationLevelId, name, sortOrder: Number(formData.get("sortOrder") ?? 0) } });
  await audit(admin.id,"UPDATECLASS");
  revalidatePath("/kelas"); revalidatePath("/admin"); masterRedirect("class", "Kelas berhasil diperbarui.");
}

export async function updateSubjectAction(formData: FormData) {
  const admin=await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const educationLevelId = String(formData.get("educationLevelId") ?? "");
  const classId = String(formData.get("classId") ?? "") || null;
  const name = String(formData.get("name") ?? "").trim();
  if (!z.string().uuid().safeParse(id).success || !z.string().uuid().safeParse(educationLevelId).success || !name) masterRedirect("subject", "Data mata pelajaran tidak valid.", "error");
  if (classId) {
    const selectedClass = await prisma.class.findUnique({ where: { id: classId }, select: { educationLevelId: true } });
    if (!selectedClass || selectedClass.educationLevelId !== educationLevelId) masterRedirect("subject", "Kelas tidak sesuai dengan jenjang.", "error");
  }
  const duplicate = await prisma.subject.findFirst({ where: { educationLevelId, classId, name, id: { not: id } }, select: { id: true } });
  if (duplicate) masterRedirect("subject", "Nama mata pelajaran sudah ada pada jenjang dan kelas tersebut.", "error");
  await prisma.subject.update({ where: { id }, data: { educationLevelId, classId, name, description: String(formData.get("description") ?? "").trim() || null } });
  await audit(admin.id,"UPDATESUBJECT");
  revalidatePath("/mata-pelajaran"); revalidatePath("/admin"); masterRedirect("subject", "Mata pelajaran berhasil diperbarui.");
}

export async function updateTopicAction(formData: FormData) {
  const admin=await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const subjectId = String(formData.get("subjectId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!z.string().uuid().safeParse(id).success || !z.string().uuid().safeParse(subjectId).success || !name) masterRedirect("topic", "Data topik tidak valid.", "error");
  const duplicate = await prisma.topic.findFirst({ where: { subjectId, name, id: { not: id } }, select: { id: true } });
  if (duplicate) masterRedirect("topic", "Nama topik sudah ada pada mata pelajaran tersebut.", "error");
  await prisma.topic.update({ where: { id }, data: { subjectId, name, description: String(formData.get("description") ?? "").trim() || null } });
  await audit(admin.id,"UPDATETOPIC");
  revalidatePath("/topik"); revalidatePath("/admin"); masterRedirect("topic", "Topik berhasil diperbarui.");
}

export async function updateQuestionAction(formData: FormData) {
  const admin = await requireUser();
  if (admin.role !== "ADMIN" && admin.role !== "TEACHER") redirect("/dashboard");
  const teacher = admin.role === "TEACHER";
  const fail: (message:string)=>never = message => teacher ? redirect(messagePath("/guru/soal",message)) : redirect("/admin/soal?"+new URLSearchParams({edit:String(formData.get("id")??""),error:message}));
  const questionId = String(formData.get("id") ?? "");
  if (!z.string().uuid().safeParse(questionId).success) fail("ID soal tidak valid.");
  const parsed = questionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) fail(parsed.error.issues[0]?.message ?? "Soal tidak valid.");
  const input = parsed.data;
  const duplicateCode = await prisma.question.findUnique({ where: { code: input.code }, select: { id: true } });
  if (duplicateCode && duplicateCode.id !== questionId) fail("Kode soal sudah digunakan.");
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId }, select: { educationLevelId: true, classId: true } });
  if (!subject) fail("Mata pelajaran tidak ditemukan.");
  if (subject.educationLevelId !== input.educationLevelId) fail("Mata pelajaran tidak sesuai dengan jenjang.");
  if (input.classId) {
    const selectedClass = await prisma.class.findUnique({ where: { id: input.classId }, select: { educationLevelId: true } });
    if (!selectedClass || selectedClass.educationLevelId !== input.educationLevelId) fail("Kelas tidak sesuai dengan jenjang.");
  }
  if (subject.classId && subject.classId !== input.classId) fail("Mata pelajaran tidak sesuai dengan kelas.");
  if (input.topicId) {
    const topic = await prisma.topic.findUnique({ where: { id: input.topicId }, select: { subjectId: true } });
    if (!topic || topic.subjectId !== input.subjectId) fail("Topik tidak sesuai dengan mata pelajaran.");
  }
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM questions WHERE id=${questionId}::uuid FOR UPDATE`;
    const previous=await tx.question.findUnique({where:{id:questionId},select:{createdById:true,status:true,code:true}});
    if (!previous||(teacher&&(previous.createdById!==admin.id||previous.status==="PUBLISHED"))) fail("Soal tidak dapat diubah.");
    await tx.question.update({ where: { id: questionId }, data: { imageUrl:input.imageUrl || null, curriculum:input.curriculum || null, semester:input.semester ? Number(input.semester):null, code: input.code, content: input.content, subjectId: input.subjectId, topicId: input.topicId || null, educationLevelId: input.educationLevelId, classId: input.classId || null, questionType:input.questionType, correctAnswer: questionKey(input), explanation: input.explanation, difficulty: input.difficulty, status: teacher ? "REVIEW" : input.status as QuestionStatus, reviewNote: teacher || input.status==="PUBLISHED" ? null : undefined } });
    await tx.questionOption.deleteMany({ where: { questionId } });
    const options=questionOptions(input);if(options.length)await tx.questionOption.createMany({ data: options.map(o=>({...o,questionId})) });
    if(!teacher&&input.status==="PUBLISHED"&&previous?.status!=="PUBLISHED"&&previous?.createdById&&await tx.user.findFirst({where:{id:previous.createdById,role:"TEACHER",disabledAt:null},select:{id:true}})){
      await tx.notification.create({data:{userId:previous.createdById,title:"Soal diterbitkan",body:input.code+" telah disetujui admin.",href:"/guru/soal"}});
    }
  });
  await audit(admin.id,"QUESTION_UPDATE",questionId);
  revalidatePath("/admin"); revalidatePath("/bank-soal"); if (teacher) redirect("/guru/soal?message=Soal+berhasil+diajukan+kembali"); redirect("/admin/soal?message=Soal+berhasil+diperbarui.");
}

export async function deleteResourceAction(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = resourceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) adminRedirect("Data hapus tidak valid.");
  const path=parsed.data.resource==="question"?"/admin/soal":parsed.data.resource==="quiz"?"/admin/paket":"/admin/master?tab="+parsed.data.resource;
  const back=(message:string,error=false):never=>redirect(path+(path.includes("?")?"&":"?")+(error?"error":"message")+"="+encodeURIComponent(message));
  try {
    switch (parsed.data.resource) {
      case "level": await prisma.educationLevel.delete({ where: { id: parsed.data.id } }); break;
      case "class": await prisma.class.delete({ where: { id: parsed.data.id } }); break;
      case "subject": await prisma.subject.delete({ where: { id: parsed.data.id } }); break;
      case "topic": await prisma.topic.delete({ where: { id: parsed.data.id } }); break;
      case "question": await prisma.question.delete({ where: { id: parsed.data.id } }); break;
      case "quiz": await prisma.quiz.delete({ where: { id: parsed.data.id, generatedPractice:false } }); break;
    }
  } catch {
    back("Data tidak dapat dihapus karena masih digunakan oleh data lain.",true);
  }
  await audit(admin.id,"DELETE_"+parsed.data.resource.toUpperCase(),parsed.data.id);
  revalidatePath("/"); revalidatePath("/bank-soal"); revalidatePath("/admin"); back("Data berhasil dihapus.");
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
  type: z.enum(["PRACTICE", "TRYOUT"]).default("PRACTICE"),
  curriculum: z.string().trim().max(80).optional(),
  semester: z.enum(["","1","2"]).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  maxAttempts: z.string().optional(),
  questionIds: z.array(z.string().uuid()).min(1, "Pilih minimal satu soal.").max(500),
});

class QuizEditorError extends Error {}

export async function saveQuizAction(_state:{error:string},formData: FormData):Promise<{error:string}> {
  const admin = await requireUser();
  if (admin.role!=="ADMIN" && admin.role!=="TEACHER") redirect("/dashboard");
  const teacher=admin.role==="TEACHER";
  const fail: (message:string)=>never=message=>{throw new QuizEditorError(message);};
  try {
  const raw = Object.fromEntries(formData);
  const questionIds = formData.getAll("questionIds").map(String);
  const parsed = quizSchema.safeParse({ ...raw, questionIds });
  if (!parsed.success) fail(parsed.error.issues[0]?.message ?? "Paket latihan tidak valid.");
  const input = parsed.data;
  if(teacher&&input.type!=="PRACTICE")fail("Guru hanya dapat membuat paket latihan.");
  if(input.slug.startsWith("latihan-acak-system-"))fail("Slug ini dicadangkan untuk latihan acak.");
  const startsAt=input.type==="TRYOUT"?parseWibDate(input.startsAt):null;
  const endsAt=input.type==="TRYOUT"?parseWibDate(input.endsAt):null;
  const maxAttempts=input.type==="TRYOUT"&&input.maxAttempts?Number(input.maxAttempts):null;
  if ((input.startsAt&&input.type==="TRYOUT"&&!startsAt)||(input.endsAt&&input.type==="TRYOUT"&&!endsAt)||(startsAt&&endsAt&&startsAt>=endsAt)||(maxAttempts!==null&&(!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>100))) fail("Jadwal atau batas percobaan tidak valid.");
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId }, select: { id: true } });
  if (!subject) fail("Mata pelajaran tidak ditemukan.");
  if (input.topicId) {
    const topic = await prisma.topic.findUnique({ where: { id: input.topicId }, select: { subjectId: true } });
    if (!topic || topic.subjectId !== input.subjectId) fail("Topik tidak sesuai dengan mata pelajaran.");
  }
  const duplicateSlug = await prisma.quiz.findUnique({ where: { slug: input.slug }, select: { id: true } });
  if (duplicateSlug && duplicateSlug.id !== input.id) fail("Slug paket sudah digunakan.");
  const questions = await prisma.question.findMany({ where: { id: { in: input.questionIds }, status: "PUBLISHED", subjectId:input.subjectId, ...(input.topicId ? {topicId:input.topicId}: {}) }, select: { id: true } });
  if (questions.length !== input.questionIds.length) fail("Semua soal harus terbit dan sesuai mata pelajaran serta topik.");
  const data = { title: input.title, slug: input.slug, description: input.description || null, subjectId: input.subjectId, topicId: input.topicId || null, durationMinutes: input.durationMinutes, passingScore: input.passingScore, status: teacher ? "DRAFT" as const : input.status as "DRAFT" | "PUBLISHED", type:input.type,startsAt,endsAt,maxAttempts,premium:false, curriculum:input.curriculum || null, semester:input.semester ? Number(input.semester):null, createdById: admin.id };
  const quiz = await prisma.$transaction(async tx=>{
    if(input.id) {
      await tx.$queryRaw`SELECT id FROM quizzes WHERE id=${input.id}::uuid FOR UPDATE`;
      const previous=await tx.quiz.findUnique({where:{id:input.id}});
      if(!previous||previous.generatedPractice||(teacher&&(previous.createdById!==admin.id||previous.status!=="DRAFT")))fail("Paket tidak dapat diubah.");
      if(await tx.quizAttempt.count({where:{quizId:input.id}}))fail("Paket yang sudah dikerjakan tidak dapat diubah. Buat paket baru agar ranking dan jadwal tetap konsisten.");
      // preserve original author
      data.createdById=previous!.createdById??admin.id;
    }
    const saved=input.id?await tx.quiz.update({where:{id:input.id},data}):await tx.quiz.create({data});
    await tx.quizQuestion.deleteMany({where:{quizId:saved.id}});
    await tx.quizQuestion.createMany({data:input.questionIds.map((questionId,index)=>({quizId:saved.id,questionId,sortOrder:index+1}))});
    return saved;
  });
  await audit(admin.id,"QUIZ_SAVE",quiz.id);
  revalidatePath("/bank-soal"); revalidatePath("/admin"); if(teacher) redirect("/guru/paket?message=Paket+disimpan+sebagai+draf"); redirect("/admin/paket?message=Paket+berhasil+disimpan.");
  }catch(error){if(error instanceof QuizEditorError)return {error:error.message};if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==="P2002")return {error:"Alamat paket sudah digunakan. Ganti slug URL."};throw error;}
}

const userRoleSchema = z.enum(["STUDENT", "TEACHER", "ADMIN"]);

export async function updateQuizStatusAction(formData: FormData) {
  const admin=await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!z.string().uuid().safeParse(id).success || !z.enum(["DRAFT", "PUBLISHED"]).safeParse(status).success) redirect(messagePath("/admin/paket","Status paket tidak valid."));
  if(status==="PUBLISHED"){
    const quiz=await prisma.quiz.findUnique({where:{id},include:{quizQuestions:{include:{question:true}}}});
    if(!quiz||!quiz.quizQuestions.length||quiz.quizQuestions.some(r=>r.question.status!=="PUBLISHED"||r.question.subjectId!==quiz.subjectId||(quiz.topicId&&r.question.topicId!==quiz.topicId)))redirect(messagePath("/admin/paket","Paket belum memiliki soal terbit yang sesuai."));
  }
  await prisma.quiz.update({ where: { id, generatedPractice:false }, data: { status: status as "DRAFT" | "PUBLISHED" } });
  await audit(admin.id,"UPDATEQUIZSTATUS");
  revalidatePath("/admin"); revalidatePath("/admin/paket"); revalidatePath("/bank-soal");
  redirect("/admin/paket?message=Status+paket+berhasil+diperbarui.");
}

const adminUserSchema = registerSchema.extend({ role: userRoleSchema });
const adminUserUpdateSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(3, "Nama minimal 3 karakter.").max(120),
  email: z.string().trim().email("Email tidak valid.").max(255),
  password: registerSchema.shape.password.optional().or(z.literal("")),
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
  await prisma.$transaction(async tx=>{
    await tx.user.update({ where: { id }, data: { role: parsedRole.data } });
    if(parsedRole.data!=="TEACHER")await tx.teacherAssignment.deleteMany({where:{teacherId:id}});
    if(parsedRole.data!=="STUDENT")await tx.teacherAssignment.deleteMany({where:{studentId:id}});
  });
  await prisma.authSession.deleteMany({where:{userId:id}});
  await audit(admin.id,"USER_ROLE",id);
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
  const admin=await requireAdmin();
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
  await audit(admin.id,"CREATEADMINUSER");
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
  const prior=await prisma.user.findUniqueOrThrow({where:{id:data.id},select:{email:true}});
  try {
    const updatedUser = await prisma.$transaction(async tx=>{
      const updated=await tx.user.update({
      where: { id: data.id },
      data: {
        name: data.name,
        email,
        role: data.role as UserRole,
        ...education,
        ...(passwordHash ? { passwordHash } : {}),
        ...(prior.email!==email ? {emailVerifiedAt:null}:{}),
      },
      select: { id: true, name: true, email: true, role: true },
      });
      if(data.role!=="TEACHER")await tx.teacherAssignment.deleteMany({where:{teacherId:data.id}});
      if(data.role!=="STUDENT")await tx.teacherAssignment.deleteMany({where:{studentId:data.id}});
      return updated;
    });
    await prisma.authSession.deleteMany({where:{userId:updatedUser.id}});
    if(prior.email!==email || passwordHash) await prisma.accountToken.deleteMany({where:{userId:updatedUser.id}});
    await audit(admin.id,"USER_UPDATE",updatedUser.id);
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
  await audit(admin.id,"USER_DELETE",id);
  revalidatePath("/admin");
  adminUsersRedirect("Pengguna berhasil dihapus.");
}
export async function retryMistakesAction(formData:FormData){
  const user=await requireUser();
  const id=String(formData.get("attemptId")??"");
  if(!z.string().uuid().safeParse(id).success)redirect("/hasil");
  const result=await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT id FROM users WHERE id=${user.id}::uuid FOR UPDATE`;
    const source=await tx.quizAttempt.findFirst({where:{id,userId:user.id,status:"COMPLETED"},include:{answers:true,quiz:{select:{slug:true,endsAt:true}}}});
    if(!source||(source.ranked&&source.quiz.endsAt&&source.quiz.endsAt>new Date()))return null;
    const snapshot=snapshotSchema.parse(source.snapshot);
    const correct=new Set(source.answers.filter(a=>a.isCorrect).map(a=>a.questionId));
    const questions=snapshot.questions.filter(q=>!correct.has(q.id));
    if(!questions.length)return null;
    const active=await tx.quizAttempt.findFirst({where:{quizId:source.quizId,userId:user.id,taskId:null,status:"IN_PROGRESS"}});
    if(active)return {id:active.id,slug:source.quiz.slug};
    const retry=await tx.quizAttempt.create({data:{userId:user.id,quizId:source.quizId,totalCount:questions.length,snapshot:{...snapshot,title:"Perbaikan · "+snapshot.title.replace(/^Perbaikan · /,""),type:"PRACTICE",questions},answers:{create:questions.map(q=>({questionId:q.id}))}}});
    return {id:retry.id,slug:source.quiz.slug};
  });
  if(!result)redirect(`/hasil/${id}`);
  redirect(`/latihan/${result.slug}/kerjakan?attempt=${result.id}`);
}
