import {FormModal} from "@/components/form-modal";
import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import {answerDisplay,questionTypeLabels} from "@/lib/question-types";
import Link from "next/link";
import { QuestionBulkSelection, BulkQuestionCheckbox } from "@/components/question-bulk-selection";
import { bulkFilterFromParams,questionListWhere } from "@/lib/question-bulk";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import { PageNav } from "@/components/workspace-controls";
import { MathText } from "@/components/math-text";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createTopicPractice, requestQuestionRevision } from "./actions";

export default async function ReviewQueue({searchParams}:{searchParams:Promise<{topic?:string;page?:string;message?:string;error?:string;q?:string;status?:string}>}){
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
  const href=(n:number)=>"/admin/review?"+new URLSearchParams({topic:topicId,q:filter.q,status:filter.status||"PUBLISHED",page:String(n)});
  return <div className="dashboard-page"><DashboardHeading title="Moderasi soal" description="Tinjau soal terbit secara berkala. Tarik soal bermasalah menjadi draf dengan catatan revisi." actions={<><Link className="btn btn-outline-secondary btn-sm" href="/admin/soal">Bank soal</Link><Link className="btn btn-outline-primary btn-sm" href="/admin/paket/massal">Buat paket massal</Link></>}/>
    {params.message&&<p role="status" className="alert alert-info mt-5">{params.message}</p>}
    <div className="grid gap-3">
      <FilterForm action="" className="dashboard-panel workspace-filter !mb-0"><label className="workspace-filter-search"><span className="form-label">Cari soal</span><input className="form-control" name="q" defaultValue={filter.q} placeholder="Kode atau isi soal"/></label><label><span className="form-label">Filter topik</span><select name="topic" className="form-select" defaultValue={topicId??""}><option value="">Semua topik</option>{topics.map(t=><option key={t.id} value={t.id}>{t.subject.educationLevel.name} · {t.subject.class?.name??"Umum"} · {t.name}</option>)}</select></label><label><span className="form-label">Status</span><select name="status" className="form-select" defaultValue={filter.status||"PUBLISHED"}><option value="PUBLISHED">Terbit</option><option value="DRAFT">Draf</option><option value="REVIEW">Review lama</option></select></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Filter</SubmitButton>{(filter.q||topicId)&&<Link className="btn btn-outline-secondary" href="/admin/review">Reset</Link>}</div></FilterForm>
      <details className="dashboard-panel"><summary className="cursor-pointer font-semibold text-sm">Buat paket dari soal terbit</summary><MutationForm className="workspace-filter mt-3 !mb-0" action={createTopicPractice}><label><span className="form-label">Susun dari soal yang sudah terbit</span><select name="topicId" className="form-select" defaultValue={topicId??""} required><option value="" disabled>Pilih topik</option>{topics.map(t=><option key={t.id} value={t.id}>{t.subject.educationLevel.name} · {t.subject.class?.name??"Umum"} · {t.name}</option>)}</select></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Membuat paket…">Buat paket draf</SubmitButton></div></MutationForm></details>
    </div>
    <p className="mt-5 mb-3 text-sm font-medium text-slate-600">{total} soal ditemukan</p>
    <QuestionBulkSelection key={JSON.stringify([filter,page])} scope="admin" filter={filter} rows={questions.map(q=>[q.id,q.updatedAt.toISOString()])} total={total}>
    <div className="mt-4 space-y-4">{questions.map(q=><article key={q.id} className="mi-workspace-card p-5">
      <div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 font-semibold text-sm"><BulkQuestionCheckbox id={q.id} code={q.code}/> {q.code}</label><span className="text-xs text-slate-500">{q.subject.educationLevel.name} · {q.subject.class?.name??"Umum"} · {q.subject.name} · {q.topic?.name??"Tanpa topik"}</span><Link href={"/admin/soal?edit="+q.id} className="ml-auto text-sm font-semibold text-teal-800">Edit soal</Link></div>
      <p className="mt-3 text-xs text-slate-600">{questionTypeLabels[q.questionType]}</p><p className="mt-4 whitespace-pre-wrap font-semibold"><MathText text={q.content}/></p>
      {q.imageUrl&&<p className="mt-2 text-sm text-slate-600">Soal bergambar — periksa gambar melalui halaman edit.</p>}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">{q.options.map(o=><div key={o.id} className={"rounded-lg p-3 text-sm "+(o.isCorrect?"bg-emerald-50 text-emerald-800":"bg-slate-50")}><strong>{o.label}.</strong> <MathText text={o.content}/></div>)}</div>
      <p className="mt-3 text-sm text-emerald-800"><strong>Kunci: </strong><MathText text={answerDisplay(q,q.correctAnswer,true)}/></p><p className="mt-3 whitespace-pre-wrap text-sm leading-6"><strong>Pembahasan: </strong><MathText text={q.explanation??"Belum tersedia"}/></p>
      {q.status!=="DRAFT"&&<div className="mt-4"><FormModal title="Kembalikan soal untuk revisi" trigger="Kembalikan untuk revisi" triggerClassName="btn btn-outline-warning btn-sm" submitLabel="Kirim catatan" pendingLabel="Mengirim…" action={requestQuestionRevision}><input type="hidden" name="id" value={q.id}/><input type="hidden" name="version" value={q.updatedAt.toISOString()}/><p className="text-sm text-slate-600">Soal {q.code} akan dikembalikan menjadi draf. Catatan ini dikirim kepada guru pembuat soal jika tersedia.</p><label><span className="form-label">Catatan revisi</span><textarea className="form-control" name="note" required minLength={5} maxLength={500} rows={4} placeholder="Jelaskan apa yang perlu diperbaiki"/></label></FormModal></div>}
    </article>)}</div>
    {!questions.length&&<div className="dashboard-panel mt-4"><DashboardEmpty title="Tidak ada soal yang cocok" description={filter.q||topicId?"Coba ubah filter.":"Soal dengan status yang dipilih akan muncul di sini."}/></div>}
    </QuestionBulkSelection>
    <PageNav page={page} total={total} limit={25} href={href}/>
  </div>;
}
