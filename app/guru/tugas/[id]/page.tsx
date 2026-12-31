import {snapshotSchema} from "@/lib/quiz";
import {MathText} from "@/components/math-text";
import {ConfirmSubmit} from "@/components/confirm-submit";
import {BackLink} from "@/components/workspace-controls";
import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {finishAttempt} from "@/lib/attempts";
import {DashboardHeading,DashboardPanel,MetricGrid,DashboardEmpty} from "@/components/dashboard-ui";
import {Feedback} from "@/components/workspace-controls";
import {dateWib,taskState,taskLabels} from "@/lib/guided-learning";
import {cancelTask} from "../actions";
export default async function TaskDetail({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{message?:string;error?:string}>}){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const {id}=await params,p=await searchParams;if(!z.string().uuid().safeParse(id).success)notFound();
 const t=await prisma.learningTask.findFirst({
  where:{id,teacherId:user.id},
  select:{
   id:true,snapshot:true,title:true,dueAt:true,cancelledAt:true,instructions:true,questionCount:true,
   group:{select:{name:true}},quiz:{select:{title:true}},_count:{select:{attempts:true}},
   recipients:{
    where:{assignment:{student:{role:"STUDENT",disabledAt:null}}},
    include:{assignment:{include:{student:{select:{id:true,name:true,class:{select:{name:true}}}}}}}
   }
  }
 });
 if(!t)notFound();
 const ids=t.recipients.map(r=>r.studentId);
 const expired=await prisma.quizAttempt.findMany({where:{taskId:id,userId:{in:ids},status:"IN_PROGRESS",expiresAt:{lte:new Date()}},select:{id:true,userId:true}});
 for(const a of expired)await finishAttempt(a.userId,a.id,[]);
 const attempts=await prisma.quizAttempt.findMany({where:{taskId:id,userId:{in:ids}},select:{userId:true,status:true,score:true,correctCount:true,totalCount:true,completedAt:true}});
 const stats=await prisma.quizAnswer.groupBy({by:["questionId","isCorrect"],where:{attempt:{taskId:id,userId:{in:ids},status:"COMPLETED"}},_count:{_all:true}});
 const snapshot=snapshotSchema.safeParse(t.snapshot);
 const lookup=new Map(attempts.map(a=>[a.userId,a]));const done=attempts.filter(a=>a.status==="COMPLETED");const now=new Date();
 return <div className="dashboard-page"><BackLink href="/guru/tugas">Daftar tugas</BackLink><DashboardHeading title={t.title} description={t.group.name+" · Tenggat "+dateWib(t.dueAt)} actions={<><a className="btn btn-outline-primary btn-sm" href={"/api/guru/tugas/"+id+"/export"}><i className="fa-solid fa-file-export mr-1" aria-hidden="true"/> Export hasil CSV</a><a className="btn btn-primary btn-sm" href={"/api/guru/tugas/"+id+"/export?format=xlsx"}>Ekspor Excel</a></>}/><Feedback message={p.message} error={p.error}/>
 {t.cancelledAt&&<p className="alert alert-warning">Tugas ini dibatalkan.</p>}
 <MetricGrid label="Ringkasan tugas" items={[{label:"Penerima aktif",value:ids.length,icon:"fa-users"},{label:"Selesai",value:done.length,icon:"fa-check-circle"},{label:"Rata-rata nilai",value:done.length?Math.round(done.reduce((s,a)=>s+a.score,0)/done.length):"—",icon:"fa-chart-simple"}]}/>
 <DashboardPanel title="Detail tugas" className="mt-4"><p className="text-sm text-slate-600">{t.quiz.title} · {t.questionCount} soal</p>{t.instructions&&<p className="mt-2 whitespace-pre-wrap text-sm">{t.instructions}</p>}
 {!t.cancelledAt&&!t._count.attempts&&t.dueAt>now&&<div className="mt-4"><ConfirmSubmit action={cancelTask} fields={{id}} title="Batalkan tugas?" label="Batalkan tugas" description="Semua penerima akan mendapat notifikasi. Tugas hanya dapat dibatalkan sebelum siswa mulai."/></div>}</DashboardPanel>
 <DashboardPanel title="Hasil siswa" description="Hanya siswa bimbingan aktif yang dapat dilihat." className="mt-4">{t.recipients.length?<div className="overflow-auto"><table className="table table-hover align-middle mb-0 text-sm"><thead><tr><th>Siswa</th><th>Status</th><th>Nilai</th><th>Dikumpulkan</th></tr></thead><tbody>{t.recipients.map(r=>{const s=r.assignment.student,a=lookup.get(s.id),status=taskLabels[taskState(t,a,now)];return <tr key={s.id}><td><Link href={"/guru/siswa/"+s.id} className="font-semibold text-teal-800">{s.name}</Link><p className="text-xs text-slate-500">{s.class?.name??"Umum"}</p></td><td><span className={"badge "+status.style}>{status.label}</span></td><td>{a?.status==="COMPLETED"?Math.round(a.score):"—"}</td><td>{a?.completedAt?dateWib(a.completedAt):"—"}</td></tr>})}</tbody></table></div>:<DashboardEmpty title="Tidak ada penerima aktif"/>}</DashboardPanel>{snapshot.success&&<DashboardPanel title="Analisis jawaban per soal" description="Hanya hasil tugas dari siswa bimbingan aktif yang sudah selesai." className="mt-4">{done.length?<div className="overflow-auto"><table className="table table-hover align-middle text-sm"><thead><tr><th>Soal</th><th>Benar</th><th>Salah/kosong</th><th>Akurasi</th></tr></thead><tbody>{snapshot.data.questions.map((q,i)=>{const rows=stats.filter(s=>s.questionId===q.id),n=rows.reduce((a,b)=>a+b._count._all,0),correct=rows.find(s=>s.isCorrect===true)?._count._all??0;return <tr key={q.id}><td><strong>{i+1}. </strong><MathText text={q.content}/></td><td>{correct}</td><td>{n-correct}</td><td>{n?Math.round(correct/n*100)+"%":"—"}</td></tr>})}</tbody></table></div>:<DashboardEmpty title="Belum ada hasil siswa"/>}</DashboardPanel>}</div>;
}
