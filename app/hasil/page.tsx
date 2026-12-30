import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {finalizeExpiredAttempts} from "@/lib/attempts";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {PageNav} from "@/components/workspace-controls";
import {cleanQuery,pageNumber,dateWib} from "@/lib/guided-learning";
export default async function ResultsPage({searchParams}:{searchParams:Promise<{q?:string;page?:string;type?:string}>}){
 const session=await requireUser();await finalizeExpiredAttempts(session.id);
 const p=await searchParams,q=cleanQuery(p.q),page=pageNumber(p.page),limit=20,type=p.type==="task"?"task":p.type==="tryout"?"tryout":p.type==="practice"?"practice":"";
 const where={userId:session.id,status:"COMPLETED" as const,...(type==="task"?{taskId:{not:null}}:type==="tryout"?{ranked:true}:type==="practice"?{ranked:false,taskId:null}:{}),...(q?{OR:[{quiz:{title:{contains:q,mode:"insensitive" as const}}},{task:{title:{contains:q,mode:"insensitive" as const}}}]}:{})};
 const [attempts,count]=await Promise.all([prisma.quizAttempt.findMany({where,include:{quiz:{include:{subject:true}},task:{select:{title:true}}},orderBy:{completedAt:"desc"},skip:(page-1)*limit,take:limit}),prisma.quizAttempt.count({where})]);
 return <div className="dashboard-page"><DashboardHeading title="Riwayat latihan" description="Cari hasil latihan, tugas, dan tryout yang sudah selesai."/><section className="dashboard-panel"><FilterForm action="" className="grid gap-2 mb-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_auto]"><input className="form-control" name="q" aria-label="Cari hasil" placeholder="Cari judul latihan" defaultValue={q}/><select className="form-select" name="type" aria-label="Jenis latihan" defaultValue={type}><option value="">Semua jenis</option><option value="task">Tugas guru</option><option value="practice">Latihan mandiri</option><option value="tryout">Tryout</option></select><SubmitButton className="btn btn-outline-primary" pendingText="Memuat hasil…">Filter</SubmitButton>{(q||type)&&<Link className="btn btn-outline-secondary" href="/hasil">Reset</Link>}</FilterForm>
 <div className="dashboard-list">{attempts.map(a=>{const held=a.ranked&&a.quiz.endsAt&&a.quiz.endsAt>new Date();return <Link key={a.id} href={"/hasil/"+a.id} className="dashboard-list-row"><div className="min-w-0"><strong className="break-words">{a.task?.title??a.quiz.title}</strong><p className="text-xs mt-1 text-slate-500">{a.task?"Tugas guru · ":""}{a.quiz.subject.name} · {a.completedAt?dateWib(a.completedAt):"—"}</p></div><div className="text-right shrink-0"><span className="badge text-bg-light">{held?"Menunggu":Math.round(a.score)}</span><p className="text-xs mt-1 text-slate-500">{held?"Tryout berlangsung":a.correctCount+"/"+a.totalCount+" benar"}</p></div></Link>})}</div>
 {!attempts.length&&<DashboardEmpty title="Tidak ada hasil latihan" description="Ubah filter atau mulai latihan baru." action={<Link href="/bank-soal" className="btn btn-outline-primary btn-sm">Mulai latihan</Link>}/>}<PageNav page={page} limit={limit} total={count} href={n=>"/hasil?"+new URLSearchParams({q,type,page:String(n)})}/></section></div>;
}
