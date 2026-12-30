import {answerDisplay,questionTypeLabels} from "@/lib/question-types";
import Link from "next/link";
import { z } from "zod";
import { MathText } from "@/components/math-text";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createTopicPractice, publishReviewedQuestions, requestQuestionRevision } from "./actions";

export default async function ReviewQueue({searchParams}:{searchParams:Promise<{topic?:string;page?:string;message?:string}>}){
  await requireAdmin();
  const params=await searchParams;
  const topicId=z.string().uuid().safeParse(params.topic).success?params.topic:undefined;
  const raw=Number(params.page??1);
  const page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,1000):1;
  const where={status:"REVIEW" as const,...(topicId?{topicId}:{})};
  const [questions,total,topics]=await Promise.all([
    prisma.question.findMany({where,include:{options:{orderBy:{sortOrder:"asc"}},subject:{include:{educationLevel:true,class:true}},topic:true},orderBy:{updatedAt:"asc"},take:25,skip:(page-1)*25}),
    prisma.question.count({where}),
    prisma.topic.findMany({where:{questions:{some:{status:{in:["REVIEW","PUBLISHED"]}}}},select:{id:true,name:true,subject:{select:{name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}}}},orderBy:{name:"asc"},take:500})
  ]);
  const href=(n:number)=>"/admin/review?"+new URLSearchParams({topic:topicId??"",page:String(n)});
  return <div className="mx-auto max-w-6xl px-5 py-8">
    <h1 className="text-3xl font-bold">Review soal</h1><p className="mt-2 text-sm text-slate-600">Periksa pertanyaan, opsi, jawaban, dan pembahasan sebelum mencentang soal untuk diterbitkan.</p>
    {params.message&&<p role="status" className="alert alert-info mt-5">{params.message}</p>}
    <div className="mt-5 grid gap-3 md:grid-cols-2">
      <form className="mi-workspace-card p-4 flex items-end gap-2"><label className="min-w-0 flex-1"><span className="form-label">Filter topik</span><select name="topic" className="form-select" defaultValue={topicId??""}><option value="">Semua topik</option>{topics.map(t=><option key={t.id} value={t.id}>{t.subject.educationLevel.name} · {t.subject.class?.name??"Umum"} · {t.name}</option>)}</select></label><button className="btn btn-outline-primary">Filter</button></form>
      <form className="mi-workspace-card p-4 flex items-end gap-2" action={createTopicPractice}><label className="min-w-0 flex-1"><span className="form-label">Susun dari soal yang sudah terbit</span><select name="topicId" className="form-select" defaultValue={topicId??""} required><option value="" disabled>Pilih topik</option>{topics.map(t=><option key={t.id} value={t.id}>{t.subject.educationLevel.name} · {t.subject.class?.name??"Umum"} · {t.name}</option>)}</select></label><button className="btn btn-primary">Buat paket draf</button></form>
    </div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-600">{total} soal menunggu review</p>{questions.length>0&&<form id="review-publish" action={publishReviewedQuestions}><button className="btn btn-primary">Terbitkan soal terpilih</button></form>}</div>
    <div className="mt-4 space-y-4">{questions.map(q=><article key={q.id} className="mi-workspace-card p-5">
      <div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 font-semibold text-sm"><input className="form-check-input" type="checkbox" name="ids" value={q.id} form="review-publish"/> {q.code}</label><input type="hidden" name={"version-"+q.id} form="review-publish" value={q.updatedAt.toISOString()}/><span className="text-xs text-slate-500">{q.subject.educationLevel.name} · {q.subject.class?.name??"Umum"} · {q.subject.name} · {q.topic?.name??"Tanpa topik"}</span><Link href={"/admin/soal?edit="+q.id} className="ml-auto text-sm font-semibold text-teal-800">Edit soal</Link></div>
      <p className="mt-3 text-xs text-slate-600">{questionTypeLabels[q.questionType]}</p><p className="mt-4 whitespace-pre-wrap font-semibold"><MathText text={q.content}/></p>
      {q.imageUrl&&<p className="mt-2 text-sm text-slate-600">Soal bergambar — periksa gambar melalui halaman edit.</p>}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">{q.options.map(o=><div key={o.id} className={"rounded-lg p-3 text-sm "+(o.isCorrect?"bg-emerald-50 text-emerald-800":"bg-slate-50")}><strong>{o.label}.</strong> <MathText text={o.content}/></div>)}</div>
      <p className="mt-3 text-sm text-emerald-800"><strong>Kunci: </strong><MathText text={answerDisplay(q,q.correctAnswer,true)}/></p><p className="mt-3 whitespace-pre-wrap text-sm leading-6"><strong>Pembahasan: </strong><MathText text={q.explanation??"Belum tersedia"}/></p>
      <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold text-teal-800">Kembalikan untuk revisi</summary><form action={requestQuestionRevision} className="mt-3 space-y-2"><input type="hidden" name="id" value={q.id}/><input type="hidden" name="version" value={q.updatedAt.toISOString()}/><textarea className="form-control" aria-label="Catatan revisi" name="note" required minLength={5} maxLength={500} placeholder="Jelaskan apa yang perlu diperbaiki"/><button className="btn btn-outline-warning btn-sm">Kirim catatan</button></form></details>
    </article>)}</div>
    {!questions.length&&<p className="empty mt-4">Tidak ada soal yang menunggu review.</p>}
    <nav className="mt-5 flex justify-between">{page>1&&<Link href={href(page-1)} className="btn btn-outline-secondary">Sebelumnya</Link>}{page*25<total&&<Link href={href(page+1)} className="btn btn-outline-secondary">Berikutnya</Link>}</nav>
  </div>;
}
