import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter.").max(120),
  email: z.string().trim().email("Email tidak valid.").max(255),
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(72).refine(p=>Buffer.byteLength(p,"utf8")<=72,"Kata sandi terlalu panjang."),
  educationLevelId: z.string().uuid().optional().or(z.literal("")),
  classId: z.string().uuid().optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi.").max(200),
});

export const questionSchema = z.object({
  code: z.string().trim().min(3).max(64),
  content: z.string().trim().min(10).max(10000),
  imageUrl:z.string().max(2000).refine(v=>v==="" || /^https:\/\//i.test(v) || /^\/api\/media\/[a-f0-9-]{36}$/.test(v),"URL gambar harus HTTPS").optional(),
  curriculum:z.string().trim().max(80).optional(),
  semester:z.enum(["","1","2"]).optional(),
  subjectId: z.string().uuid(),
  topicId: z.string().uuid().optional().or(z.literal("")),
  educationLevelId: z.string().uuid(),
  classId: z.string().uuid().optional().or(z.literal("")),
  correctAnswer: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().trim().min(3),
  difficulty: z.coerce.number().int().min(1).max(3),
  status: z.enum(["DRAFT", "REVIEW", "PUBLISHED"]),
  optionA: z.string().trim().min(1),
  optionB: z.string().trim().min(1),
  optionC: z.string().trim().min(1),
  optionD: z.string().trim().min(1),
});

