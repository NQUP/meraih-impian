import Link from "next/link";
import {DashboardHeading,DashboardPanel,DashboardEmpty,MetricGrid} from "@/components/dashboard-ui";
import { finalizeExpiredAttempts } from "@/lib/attempts";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export default async function ProgressPage(){
 const user=await requireUser();
 await finalizeExpiredAttempts(user.id);
 const attempts=await prisma.quizAttempt.findMany({where:{userId:user.id,status:"COMPLETED",OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:new Date()}}}]},include:{quiz:{include:{subject:true}}},orderBy:{completedAt:"desc"},take:100});
 const groups=new Map<string,{name:string;correct:number;total:number}>();
 for(const a of attempts){const g=groups.get(a.quiz.subjectId)??{name:a.quiz.subject.name,correct:0,total:0};g.correct+=a.correctCount;g.total+=a.totalCount;groups.set(a.quiz.subjectId,g);}
 const subjects=[...groups.entries()].map(([id,g])=>({...g,id,accuracy:g.total?Math.round(g.correct/g.total*100):0})).sort((a,b)=>a.accuracy-b.accuracy);
 const total=attempts.reduce((n,a)=>n+a.totalCount,0);
 const correct=attempts.reduce((n,a)=>n+a.correctCount,0);
 const average=attempts.length?Math.round(attempts.reduce((n,a)=>n+a.score,0)/attempts.length):0;
 const recent=attempts.slice(0,10).reverse();
 const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"});
 const days=new Set(attempts.flatMap(a=>a.completedAt?[day.format(a.completedAt)]:[]));
 let streak=0;const now=new Date();while(days.has(day.format(new Date(now.getTime()-streak*86400000))))streak++;
 const weakest=subjects[0];
 return <div className="dashboard-page"><DashboardHeading title="Perkembangan belajar" description="Ringkasan dari maksimal 100 latihan terakhir." actions={<Link href="/hasil" className="btn btn-outline-secondary btn-sm">Riwayat latihan</Link>}/>
 <MetricGrid label="Ringkasan perkembangan" items={[{label:"Latihan selesai",value:attempts.length,icon:"fa-list-check"},{label:"Akurasi",value:total?Math.round(correct/total*100)+"%":"—",icon:"fa-check-circle"},{label:"Rata-rata nilai",value:attempts.length?average:"—",icon:"fa-chart-line"},{label:"Hari berturut-turut",value:streak+" hari",icon:"fa-calendar-check"}]}/>
 <DashboardPanel title="10 hasil terakhir" description="Nilai dari latihan terlama ke terbaru" className="mt-4">{recent.length?<div className="flex min-h-44 items-end gap-2 sm:gap-4" role="img" aria-label={recent.map(a=>a.quiz.title+": "+Math.round(a.score)).join(", ")}>{recent.map((a,i)=><div key={a.id} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2" title={a.quiz.title}><span className="text-xs font-semibold">{Math.round(a.score)}</span><div className="w-full max-w-12 rounded-t-sm bg-teal-700" style={{height:Math.max(3,a.score)*1.2}}/><span className="text-xs text-slate-500">{i+1}</span></div>)}</div>:<DashboardEmpty title="Belum ada hasil latihan" description="Selesaikan latihan untuk melihat grafik nilai." action={<Link href="/bank-soal" className="btn btn-primary btn-sm">Mulai latihan</Link>}/>}</DashboardPanel>
 <div className="dashboard-split mt-4"><DashboardPanel title="Penguasaan pelajaran">{subjects.length?<div className="space-y-4">{subjects.map(s=><div key={s.id}><div className="flex justify-between gap-3 text-sm"><span>{s.name}</span><strong>{s.accuracy}%</strong></div><div className="progress mt-2" style={{height:7}} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.accuracy} aria-label={s.name}><div className="progress-bar" style={{width:s.accuracy+"%"}}/></div></div>)}</div>:<DashboardEmpty title="Belum ada data penguasaan"/>}</DashboardPanel>
 <DashboardPanel title="Rekomendasi dan pencapaian"><p className="text-sm text-slate-600">{weakest?`Perkuat ${weakest.name}, dengan akurasi ${weakest.accuracy}%.`:"Mulai latihan untuk mendapatkan rekomendasi."}</p><Link href={weakest?"/bank-soal?subject="+weakest.id:"/bank-soal"} className="btn btn-outline-primary btn-sm mt-3">Pilih latihan</Link><h3 className="mt-5 border-t pt-4 font-semibold text-sm">Pencapaian</h3><div className="mt-3 space-y-2">{[["Langkah pertama",attempts.length>=1],["10 latihan",attempts.length>=10],["Skor sempurna",attempts.some(a=>a.score===100)],["3 hari konsisten",streak>=3]].map(([label,earned])=><div className="flex items-center justify-between gap-2 text-sm" key={String(label)}><span>{label}</span><span className={"badge "+(earned?"text-bg-success":"text-bg-light")}>{earned?"Tercapai":"Belum"}</span></div>)}</div></DashboardPanel></div></div>;
}
