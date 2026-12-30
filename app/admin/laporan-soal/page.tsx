import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {PageNav} from "@/components/workspace-controls";
import { MathText } from "@/components/math-text";
import { resolveQuestionReport } from "@/app/question-report-actions";
const reasons:Record<string,string>={"QUESTION":"Isi pertanyaan","ANSWER":"Kunci jawaban","EXPLANATION":"Pembahasan","IMAGE":"Gambar","OTHER":"Lainnya"};
export default async function ReportQueue({searchParams}:{searchParams:Promise<{status?:string;page?:string;message?:string}>}){
  await requireAdmin();
  const p=await searchParams;
  const done=p.status==="done";
  const raw=Number(p.page??1);
  const page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,1000):1;
  const where={resolvedAt:done?{not:null}:null};
  const [reports,count,open]=await Promise.all([
    prisma.questionReport.findMany({where,include:{question:{select:{id:true,code:true,content:true}},attempt:{select:{quiz:{select:{title:true}}}}},orderBy:{createdAt:"desc"},skip:(page-1)*25,take:25}),
    prisma.questionReport.count({where}),
    prisma.questionReport.count({where:{resolvedAt:null}})
  ]);
  const href=(n:number)=>"/admin/laporan-soal?"+new URLSearchParams({status:done?"done":"open",page:String(n)});
  return <div className="dashboard-page"><DashboardHeading title="Laporan kesalahan soal" description="Tinjau masukan peserta tanpa mengubah nilai historis mereka."/>{p.message&&<p className="alert alert-info mt-4">{p.message}</p>}
    <nav className="nav nav-pills gap-2 mb-4" aria-label="Status laporan"><Link href="/admin/laporan-soal" className={"nav-link "+(!done?"active":"")} aria-current={!done?"page":undefined}>Menunggu ({open})</Link><Link href="/admin/laporan-soal?status=done" className={"nav-link "+(done?"active":"")} aria-current={done?"page":undefined}>Selesai</Link></nav>
    <div className="mt-4 space-y-4">{reports.map(r=><article key={r.id} className="mi-workspace-card p-5"><div className="flex flex-wrap justify-between gap-3"><div><span className="badge text-bg-light">{reasons[r.reason]??r.reason}</span><h2 className="mt-2 font-bold">{r.question.code}</h2><p className="text-xs text-slate-500">{r.attempt.quiz.title} · {r.createdAt.toLocaleDateString("id-ID",{timeZone:"Asia/Jakarta"})}</p></div><Link href={"/admin/soal?edit="+r.question.id} className="btn btn-outline-primary btn-sm self-start">Periksa soal</Link></div><p className="mt-3 whitespace-pre-wrap text-sm"><MathText text={r.question.content}/></p><p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm"><strong>Laporan:</strong> {r.detail}</p>{r.resolvedAt?<p className="mt-3 text-sm text-emerald-800"><strong>Penyelesaian:</strong> {r.resolution}</p>:<MutationForm action={resolveQuestionReport} className="mt-4 space-y-2"><input type="hidden" name="id" value={r.id}/><label className="block"><span className="form-label">Catatan penyelesaian</span><textarea className="form-control" name="resolution" minLength={5} maxLength={500} required/></label><SubmitButton className="btn btn-primary btn-sm" pendingText="Memproses…">Tandai selesai</SubmitButton></MutationForm>}</article>)}</div>
    {!reports.length&&<div className="dashboard-panel mt-4"><DashboardEmpty title="Belum ada laporan di daftar ini"/></div>}<PageNav page={page} total={count} limit={25} href={href}/>
  </div>;
}
