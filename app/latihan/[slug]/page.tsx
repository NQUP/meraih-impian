import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/page-intro";
import { startQuizAction } from "@/app/actions";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;const quiz=await prisma.quiz.findFirst({where:{slug,status:"PUBLISHED"},select:{title:true,description:true}});return quiz?{title:quiz.title,description:quiz.description??"Latihan soal Meraih Impian.",alternates:{canonical:`/latihan/${slug}`}}:{title:"Paket tidak ditemukan",robots:{index:false}};
}
export default async function QuizDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const quiz = await prisma.quiz.findFirst({ where: { slug, status: "PUBLISHED",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}} }, include: { subject: true, topic: true, _count: { select: { quizQuestions: true } } } });
  if (!quiz) notFound();
  return <><PageIntro eyebrow="Detail latihan" title={quiz.title} description={quiz.description ?? "Latihan siap dikerjakan."} crumbs={[{ label: "Bank Soal", href: "/bank-soal" }, { label: quiz.title }]} /><section className="content-section"><div className="shell quiz-layout"><aside className="quiz-info"><span className="tag tag-green">{quiz.subject.name}</span><h1>Siap menguji pemahamanmu?</h1><p>Jawaban dinilai di server setelah dikirim. Kamu dapat melihat kunci dan pembahasan ketika latihan selesai.</p><div className="quiz-facts"><span>{quiz._count.quizQuestions} soal</span><span>{quiz.type==="TRYOUT"?`${quiz.durationMinutes} menit`:"Tanpa batas waktu"}</span><span>Target {quiz.passingScore}</span></div><form action={startQuizAction}><input type="hidden" name="quizId" value={quiz.id} /><button className="button" type="submit">Mulai latihan</button></form></aside><article className="card"><p className="eyebrow">Petunjuk</p><h3>Kerjakan dengan tenang</h3><p>Gunakan navigasi nomor untuk berpindah soal. Pada tryout, waktu berjalan sejak sesi dimulai. Latihan biasa tidak memiliki batas waktu. Pastikan seluruh jawaban terisi sebelum mengirim.</p>{quiz.topic && <p className="meta" style={{ marginTop: "1rem" }}>Topik: {quiz.topic.name}</p>}</article></div></section></>;
}

