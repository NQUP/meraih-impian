import {answerDisplay,questionTypeLabels} from "@/lib/question-types";
import Link from "next/link";
import { QuestionBulkSelection, BulkQuestionCheckbox } from "@/components/question-bulk-selection";
import { bulkFilterFromParams,questionListWhere } from "@/lib/question-bulk";
import { PageNav } from "@/components/workspace-controls";
import { MathText } from "@/components/math-text";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createTopicPractice, requestQuestionRevision } from "./actions";

export default async function ReviewQueue({searchParams}:{searchParams:Promise<{topic?:string;page?:string;message?:string;q?:string}>}){
  const user=await requireAdmin();
  const params=await searchParams;
  const filter=bulkFilterFromParams(params);
  const topicId=filter.topic;
  const raw=Number(params.page??1);
  const requested=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,1000):1;
  const where=questionListWhere("admin",filter,user.id);
  const total=await prisma.question.count({where});
  const page=Math.min(requested,Math.max(1,Math.ceil(total/25)));
  const [questions,topics]=await Promise.all([
    prisma.question.findMany({where,include:{options:{orderBy:{sortOrder:"asc"}},subject:{include:{educationLevel:true,class:true}},topic:true},orderBy:[{updatedAt:"asc"},{id:"asc"}],take:25,skip:(page-1)*25}),
    prisma.topic.findMany({where:{questions:{some:{status:{in:["REVIEW","PUBLISHED"]}}}},select:{id:true,name:true,subject:{select:{name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}}}},orderBy:{name:"asc"},take:500})
  ]);
  const href=(n:number)=>"/admin/review?"+new URLSearchParams({topic:topicId,q:filter.q,page:String(n)});
  return <div className="mx-auto max-w-6xl px-5 py-8">
    <h1 className="text-3xl font-bold">Review soal</h1><p className="mt-2 text-sm text-slate-600">Periksa pertanyaan, opsi, jawaban, dan pembahasan sebelum mencentang soal untuk diterbitkan.</p>
    {params.message&&<p role="status" className="alert alert-info mt-5">{params.message}</p>}
    <div className="mt-5 grid gap-3 md:grid-cols-2">
      <form className="mi-workspace-card p-4 flex flex-wrap items-end gap-2"><label className="w-full"><span className="form-label">Cari soal</span><input className="form-control" name="q" defaultValue={filter.q} placeholder="Kode atau isi soal"/></label><label className="min-w-0 flex-1"><span className="form-label">Filter topik</span><select name="topic" className="form-select" defaultValue={topicId??""}><option value="">Semua topik</option>{topics.map(t=><option key={t.id} value={t.id}>{t.subject.educationLevel.name} · {t.subject.class?.name??"Umum"} · {t.name}</option>)}</select></label><button className="btn btn-outline-primary">Filter</button>{(filter.q||topicId)&&<Link className="btn btn-outline-secondary" href="/admin/review">Reset</Link>}</form>
      <form className="mi-workspace-card p-4 flex items-end gap-2" action={createTopicPractice}><label className="min-w-0 flex-1"><span className="form-label">Susun dari soal yang sudah terbit</span><select name="topicId" className="form-select" defaultValue={topicId??""} required><option value="" disabled>Pilih topik</option>{topics.map(t=><option key={t.id} value={t.id}>{t.subject.educationLevel.name} · {t.subject.class?.name??"Umum"} · {t.name}</option>)}</select></label><button className="btn btn-primary">Buat paket draf</button></form>
    </div>
    <p className="mt-5 mb-3 text-sm text-slate-600">{total} soal menunggu review</p>
    <QuestionBulkSelection key={JSON.stringify([filter,page])} scope="admin" filter={filter} rows={questions.map(q=>[q.id,q.updatedAt.toISOString()])} total={total}>
    <div className="mt-4 space-y-4">{questions.map(q=><article key={q.id} className="mi-workspace-card p-5">
      <div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 font-semibold text-sm"><BulkQuestionCheckbox id={q.id} code={q.code}/> {q.code}</label><span className="text-xs text-slate-500">{q.subject.educationLevel.name} · {q.subject.class?.name??"Umum"} · {q.subject.name} · {q.topic?.name??"Tanpa topik"}</span><Link href={"/admin/soal?edit="+q.id} className="ml-auto text-sm font-semibold text-teal-800">Edit soal</Link></div>
      <p className="mt-3 text-xs text-slate-600">{questionTypeLabels[q.questionType]}</p><p className="mt-4 whitespace-pre-wrap font-semibold"><MathText text={q.content}/></p>
      {q.imageUrl&&<p className="mt-2 text-sm text-slate-600">Soal bergambar — periksa gambar melalui halaman edit.</p>}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">{q.options.map(o=><div key={o.id} className={"rounded-lg p-3 text-sm "+(o.isCorrect?"bg-emerald-50 text-emerald-800":"bg-slate-50")}><strong>{o.label}.</strong> <MathText text={o.content}/></div>)}</div>
      <p className="mt-3 text-sm text-emerald-800"><strong>Kunci: </strong><MathText text={answerDisplay(q,q.correctAnswer,true)}/></p><p className="mt-3 whitespace-pre-wrap text-sm leading-6"><strong>Pembahasan: </strong><MathText text={q.explanation??"Belum tersedia"}/></p>
      <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold text-teal-800">Kembalikan untuk revisi</summary><form action={requestQuestionRevision} className="mt-3 space-y-2"><input type="hidden" name="id" value={q.id}/><input type="hidden" name="version" value={q.updatedAt.toISOString()}/><textarea className="form-control" aria-label="Catatan revisi" name="note" required minLength={5} maxLength={500} placeholder="Jelaskan apa yang perlu diperbaiki"/><button className="btn btn-outline-warning btn-sm">Kirim catatan</button></form></details>
    </article>)}</div>
    {!questions.length&&<p className="empty mt-4">Tidak ada soal yang menunggu review.</p>}
    </QuestionBulkSelection>
    <PageNav page={page} total={total} limit={25} href={href}/>
  </div>;
}
