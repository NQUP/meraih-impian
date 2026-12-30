import Link from "next/link";
import { redirect } from "next/navigation";
import { ActivityChart, DashboardEmpty, DashboardHeading, DashboardPanel, MetricGrid } from "@/components/dashboard-ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params={tab?:string;message?:string;error?:string};
const wib="Asia/Jakarta";

export default async function AdminPage({searchParams}:{searchParams:Promise<Params>}){
  await requireAdmin();
  const params=await searchParams;
  // Preserve existing post-action links and management actions without loading
  // hundreds of records into the overview.
  const destinations:Record<string,string>={packages:"/admin/paket",questions:"/admin/soal",users:"/admin/pengguna"};
  if(params.tab&&destinations[params.tab]) {
    const query=new URLSearchParams();
    if(params.message)query.set("message",params.message);
    if(params.error)query.set("error",params.error);
    redirect(destinations[params.tab]+(query.size?"?"+query:""));
  }
  const now=new Date();
  const dayKey=(date:Date)=>date.toLocaleDateString("en-CA",{timeZone:wib});
  const days=Array.from({length:7},(_,index)=>new Date(now.getTime()-(6-index)*86400000));
  const monthStart=new Date(dayKey(now).slice(0,7)+"-01T00:00:00+07:00");
  const [students,questions,packages,attempts,newStudents,newQuestions,newPackages,newAttempts,activity,levels,groups,reviewCount,reports,draftPackages,recent]=await Promise.all([
    prisma.user.count({where:{role:"STUDENT"}}),
    prisma.question.count(),
    prisma.quiz.count({where:{generatedPractice:false}}),
    prisma.quizAttempt.count({where:{status:"COMPLETED"}}),
    prisma.user.count({where:{role:"STUDENT",createdAt:{gte:monthStart}}}),
    prisma.question.count({where:{createdAt:{gte:monthStart}}}),
    prisma.quiz.count({where:{generatedPractice:false,createdAt:{gte:monthStart}}}),
    prisma.quizAttempt.count({where:{status:"COMPLETED",completedAt:{gte:monthStart}}}),
    prisma.quizAttempt.findMany({where:{status:"COMPLETED",completedAt:{gte:new Date(dayKey(days[0])+"T00:00:00+07:00")}},select:{completedAt:true}}),
    prisma.educationLevel.findMany({orderBy:{sortOrder:"asc"},select:{id:true,name:true}}),
    prisma.user.groupBy({by:["educationLevelId"],where:{role:"STUDENT"},_count:{_all:true}}),
    prisma.question.count({where:{status:"DRAFT"}}),
    prisma.questionReport.count({where:{resolvedAt:null}}),
    prisma.quiz.count({where:{generatedPractice:false,status:"DRAFT"}}),
    prisma.question.findMany({orderBy:{updatedAt:"desc"},take:5,select:{id:true,code:true,content:true,status:true,subject:{select:{name:true}},educationLevel:{select:{name:true}}}}),
  ]);
  const chart=days.map(day=>({label:day.toLocaleDateString("id-ID",{weekday:"short",timeZone:wib}),count:activity.filter(a=>a.completedAt&&dayKey(a.completedAt)===dayKey(day)).length}));
  const month=now.toLocaleDateString("id-ID",{month:"long",year:"numeric",timeZone:wib});
  const tasks=[
    {label:"Draf soal",value:reviewCount,href:"/admin/review?status=DRAFT"},
    {label:"Laporan soal belum selesai",value:reports,href:"/admin/laporan-soal"},
    {label:"Paket masih draf",value:draftPackages,href:"/admin/paket"},
  ];
  return <div className="dashboard-page">
    <DashboardHeading title="Ringkasan platform" description={month} actions={<Link href="/admin/laporan" className="btn btn-outline-primary btn-sm"><i className="fa-solid fa-chart-column mr-2" aria-hidden="true"/>Lihat laporan</Link>}/>
    {(params.message||params.error)&&<p className={`alert ${params.error?"alert-danger":"alert-success"}`} role="status">{params.error??params.message}</p>}
    <MetricGrid label="Statistik platform" items={[
      {label:"Total siswa",value:students,detail:`+${newStudents} bulan ini`,icon:"fa-user-graduate",href:"/admin/pengguna?role=STUDENT"},
      {label:"Total soal",value:questions,detail:`+${newQuestions} bulan ini`,icon:"fa-book-open",href:"/admin/soal"},
      {label:"Paket latihan & tryout",value:packages,detail:`+${newPackages} bulan ini`,icon:"fa-layer-group",href:"/admin/paket"},
      {label:"Latihan selesai",value:attempts,detail:`+${newAttempts} bulan ini`,icon:"fa-circle-check",href:"/admin/laporan"},
    ]}/>
    <div className="dashboard-split mt-5">
      <DashboardPanel title="Aktivitas latihan" description="Latihan selesai dalam 7 hari terakhir"><ActivityChart items={chart}/></DashboardPanel>
      <DashboardPanel title="Perlu ditindaklanjuti"><div className="dashboard-task-list">{tasks.map(task=><Link href={task.href} key={task.href} className="dashboard-task"><span>{task.label}</span><strong className={task.value?"text-amber-700":"text-slate-500"}>{task.value.toLocaleString("id-ID")}</strong><i aria-hidden="true" className="fa-solid fa-chevron-right text-xs text-slate-400"/></Link>)}</div></DashboardPanel>
    </div>
    <div className="dashboard-split mt-5">
      <DashboardPanel title="Soal terbaru" action={<Link className="btn btn-outline-primary btn-sm" href="/admin/soal">Lihat daftar</Link>}>
        {recent.length?<div className="dashboard-list">{recent.map(q=><Link href={"/admin/soal?edit="+q.id} key={q.id} className="dashboard-list-row"><div className="min-w-0"><p className="truncate text-sm font-semibold">{q.content.replace("[DATA DEMONSTRASI] ","")}</p><p className="mt-1 text-xs text-slate-500">{q.code} · {q.educationLevel.name} · {q.subject.name}</p></div><span className={`badge ${q.status==="REVIEW"?"text-bg-warning":q.status==="PUBLISHED"?"text-bg-success":"text-bg-secondary"}`}>{q.status==="REVIEW"?"Review":q.status==="PUBLISHED"?"Terbit":"Draf"}</span></Link>)}</div>:<DashboardEmpty title="Belum ada soal" action={<Link className="btn btn-outline-primary btn-sm" href="/admin/soal/baru">Tambah soal</Link>}/>}
      </DashboardPanel>
      <DashboardPanel title="Siswa per jenjang">
        {levels.length?<div className="space-y-4 pt-2">{levels.map(level=>{const count=groups.find(g=>g.educationLevelId===level.id)?._count._all??0;return <div key={level.id}><div className="mb-2 flex justify-between text-sm"><span>{level.name}</span><strong>{count.toLocaleString("id-ID")}</strong></div><div className="progress" style={{height:6}} role="progressbar" aria-label={level.name} aria-valuenow={count} aria-valuemin={0} aria-valuemax={Math.max(students,1)}><div className="progress-bar" style={{width:`${students?count/students*100:0}%`}}/></div></div>})}</div>:<DashboardEmpty title="Belum ada jenjang"/>}
      </DashboardPanel>
    </div>
  </div>;
}
