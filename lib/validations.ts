import { z } from "zod";
import { normalizeAnswer, normalizeText, questionOptions, questionTypes } from "./question-types";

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
  code: z.string().trim().max(64).optional(),
  content: z.string().trim().min(10).max(10000),
  imageUrl:z.string().max(2000).refine(v=>v==="" || /^https:\/\//i.test(v) || /^\/api\/media\/[a-f0-9-]{36}$/.test(v),"URL gambar harus HTTPS").optional(),
  curriculum:z.string().trim().max(80).optional(),
  semester:z.enum(["","1","2"]).optional(),
  subjectId: z.string().uuid(),
  topicId: z.string().uuid().optional().or(z.literal("")),
  educationLevelId: z.string().uuid(),
  classId: z.string().uuid().optional().or(z.literal("")),
  questionType: z.enum(questionTypes).default("SINGLE_CHOICE"),
  correctAnswer: z.string().trim().min(1,"Isi kunci jawaban.").max(1012),
  explanation: z.string().trim().min(3),
  difficulty: z.coerce.number().int().min(1).max(3),
  status: z.enum(["DRAFT", "REVIEW", "PUBLISHED"]),
  optionA: z.string().trim().max(4000).optional(),
  optionB: z.string().trim().max(4000).optional(),
  optionC: z.string().trim().max(4000).optional(),
  optionD: z.string().trim().max(4000).optional(),
  optionE: z.string().trim().max(4000).optional(),
}).superRefine((q,ctx)=>{
  const fail=(message:string)=>ctx.addIssue({code:"custom",path:["correctAnswer"],message});
  if(q.questionType==="SHORT_ANSWER"){
    const keys=q.correctAnswer.split("|").map(v=>v.trim());
    if(keys.length>5||keys.some(v=>!v||v.length>200)||new Set(keys.map(normalizeText)).size!==keys.length)fail("Isi 1–5 jawaban berbeda, maksimal 200 karakter per jawaban. Pisahkan alternatif dengan |.");
    return;
  }
  const options=questionOptions(q);
  if(q.questionType!=="TRUE_FALSE"&&(!q.optionA||!q.optionB||!q.optionC||!q.optionD))fail("Opsi A–D wajib diisi.");
  if(new Set(options.map(o=>normalizeText(o.content))).size!==options.length)fail("Opsi jawaban harus berbeda.");
  const key=normalizeAnswer({questionType:q.questionType,options},q.correctAnswer);
  if(!key||(q.questionType==="MULTIPLE_CHOICE"&&key.split(",").length<2))fail(q.questionType==="MULTIPLE_CHOICE"?"Pilih minimal dua jawaban benar.":"Pilih satu jawaban yang tersedia.");
});

