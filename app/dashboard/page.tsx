import Link from "next/link";
import { ActivityChart, DashboardEmpty, DashboardHeading, DashboardPanel, MetricGrid } from "@/components/dashboard-ui";
import { redirect } from "next/navigation";
import { finalizeExpiredAttempts } from "@/lib/attempts";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function formatMinutes(minutes: number) {
  return `${Math.floor(minutes / 60)}j ${String(minutes % 60).padStart(2, "0")}m`;
}

export default async function DashboardPage() {
  const session = await requireUser();
  if(session.role === "TEACHER") redirect("/guru");
  if(session.role === "ADMIN") redirect("/admin");
  await finalizeExpiredAttempts(session.id);
  const [user, completedAttempts, activeAttempt, pendingTasks] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: session.id }, include: { educationLevel: true, class: true } }),
    prisma.quizAttempt.findMany({ where: { userId: session.id, status: "COMPLETED", OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:new Date()}}}] }, include: { quiz: { include: { subject: true } } }, orderBy: { completedAt: "desc" }, take: 100 }),
    prisma.quizAttempt.findFirst({ where: { userId: session.id, status: "IN_PROGRESS" }, include: { quiz: { include: { subject: true, _count: { select: { quizQuestions: true } } } }, answers: true }, orderBy: { updatedAt: "desc" } }),
    prisma.taskRecipient.count({where:{studentId:session.id,assignment:{teacher:{role:"TEACHER",disabledAt:null}},task:{cancelledAt:null,dueAt:{gt:new Date()},attempts:{none:{userId:session.id,status:"COMPLETED"}}}}}),
  ]);

  const totalQuestions = completedAttempts.reduce((total, attempt) => total + attempt.totalCount, 0);
  const totalCorrect = completedAttempts.reduce((total, attempt) => total + attempt.correctCount, 0);
  const accuracy = totalQuestions ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const totalMinutes = completedAttempts.reduce((total, attempt) => total + Math.max(1, Math.round(((attempt.completedAt?.getTime() ?? attempt.updatedAt.getTime()) - attempt.startedAt.getTime()) / 60000)), 0);
  const subjectCounts = new Map<string, number>();
  completedAttempts.forEach((attempt) => subjectCounts.set(attempt.quiz.subject.name, (subjectCounts.get(attempt.quiz.subject.name) ?? 0) + 1));
  const favorites = [...subjectCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const now = new Date();
  const dayKey=(d:Date)=>d.toLocaleDateString("en-CA",{timeZone:"Asia/Jakarta"});
  const rhythm = Array.from({ length: 7 }, (_, dayIndex) => {
    const date = new Date(now.getTime() - (6 - dayIndex)*86400000);
    const label = new Intl.DateTimeFormat("id-ID", { weekday: "short",timeZone:"Asia/Jakarta" }).format(date);
    const count = completedAttempts.filter((attempt) => attempt.completedAt && dayKey(attempt.completedAt) === dayKey(date)).length;
    return { label, count };
  });
  const recommendation = await prisma.quiz.findFirst({
    where:{status:"PUBLISHED",type:"PRACTICE",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}},
      ...(user.educationLevelId||user.classId ? {subject:{...(user.educationLevelId?{educationLevelId:user.educationLevelId}:{}),...(user.classId?{OR:[{classId:user.classId},{classId:null}]}:{})}}:{})},
    include:{subject:true,_count:{select:{quizQuestions:true}}},orderBy:{createdAt:"desc"}
  });
  const completedToday = completedAttempts.filter((attempt) => attempt.completedAt && dayKey(attempt.completedAt) === dayKey(now)).reduce((total, attempt) => total + attempt.totalCount, 0);
  const target = user.dailyGoal;

  const goalPercent = target > 0 ? Math.min(100,Math.round(completedToday / target * 100)) : 0;
  const dateLabel = new Intl.DateTimeFormat("id-ID", { weekday:"long", day:"numeric", month:"long", year:"numeric", timeZone:"Asia/Jakarta" }).format(now);
  return <div className="dashboard-page">
    <DashboardHeading title={`Halo, ${user.name.split(" ")[0]}!`} description={`${dateLabel} · ${user.educationLevel?.name??"Siswa"}${user.class?.name?" · "+user.class.name:""}`}/>
    <div className="dashboard-start mb-5">
      <div className="min-w-0"><h2>{activeAttempt?.quiz.title ?? "Mulai belajar"}</h2><p>{activeAttempt?`${activeAttempt.quiz.subject.name} · ${activeAttempt.answers.filter(a=>a.selectedLabel).length} dari ${activeAttempt.totalCount} soal terjawab`:"Pilih latihan atau pelajari materi yang sesuai dengan kelasmu."}</p></div>
      <div className="flex flex-wrap gap-2">
        {!activeAttempt&&<Link href={"/materi?"+new URLSearchParams({level:user.educationLevelId??"",class:user.classId??""})} className="btn btn-outline-primary btn-sm">Buka materi</Link>}
        <Link href={activeAttempt?`/latihan/${activeAttempt.quiz.slug}/kerjakan?attempt=${activeAttempt.id}`:"/bank-soal"} className="btn btn-primary btn-sm">{activeAttempt?"Lanjutkan latihan":"Mulai latihan"} <i className="fa-solid fa-arrow-right ml-1" aria-hidden="true"/></Link>
      </div>
    </div>
    {pendingTasks>0&&<div className="dashboard-start mb-5"><div><h2>{pendingTasks} tugas perlu dikerjakan</h2><p>Periksa tugas dari guru sebelum tenggat.</p></div><Link className="btn btn-primary btn-sm" href="/tugas?status=waiting">Lihat tugas</Link></div>}
    <MetricGrid label="Ringkasan belajar" items={[
      {label:"Soal dikerjakan",value:totalQuestions,detail:"Dari latihan selesai",icon:"fa-list-check",href:"/hasil"},
      {label:"Jawaban benar",value:totalCorrect,detail:`${accuracy}% akurasi`,icon:"fa-circle-check",href:"/perkembangan"},
      {label:"Waktu belajar",value:formatMinutes(totalMinutes),detail:"Total waktu latihan",icon:"fa-clock",href:"/perkembangan"},
    ]}/>
    <div className="dashboard-split mt-5">
      <DashboardPanel title="Aktivitas belajar" description="Latihan selesai dalam 7 hari terakhir" action={<Link className="btn btn-outline-primary btn-sm" href="/perkembangan">Lihat progres</Link>}>
        <ActivityChart items={rhythm}/>
      </DashboardPanel>
      <DashboardPanel title="Target harian" action={<Link href="/profil" className="btn btn-outline-secondary btn-sm">Atur target</Link>}>
        <div className="flex items-baseline gap-1"><strong className="text-3xl font-bold tabular-nums text-slate-800">{Math.min(completedToday,target)}</strong><span className="text-sm text-slate-500">/ {target} soal</span></div>
        <div className="progress mt-3" style={{height:8}} role="progressbar" aria-label="Progres target harian" aria-valuenow={goalPercent} aria-valuemin={0} aria-valuemax={100}><div className="progress-bar" style={{width:`${goalPercent}%`}}/></div>
        <p className="mt-3 text-sm text-slate-600">{goalPercent>=100?"Target hari ini tercapai.":`Tersisa ${Math.max(target-completedToday,0)} soal untuk mencapai target.`}</p>
      </DashboardPanel>
    </div>
    <div className="dashboard-split mt-5">
      <DashboardPanel title="Riwayat latihan" action={<Link href="/hasil" className="btn btn-outline-primary btn-sm">Lihat semua</Link>}>
        {completedAttempts.length?<div className="dashboard-list">{completedAttempts.slice(0,5).map(attempt=><Link key={attempt.id} href={`/hasil/${attempt.id}`} className="dashboard-list-row"><div className="min-w-0"><p className="truncate font-semibold">{attempt.quiz.title}</p><p className="mt-1 text-xs text-slate-500">{attempt.quiz.subject.name} · {attempt.completedAt?.toLocaleDateString("id-ID",{timeZone:"Asia/Jakarta"})}</p></div><span className="badge text-bg-light">{Math.round(attempt.score)}</span></Link>)}</div>:<DashboardEmpty title="Belum ada latihan selesai" description="Hasil dan nilai latihanmu akan tampil di sini."/>}
      </DashboardPanel>
      <div className="min-w-0 space-y-4">
        {recommendation&&<DashboardPanel title="Rekomendasi latihan"><p className="text-xs text-slate-500">{recommendation.subject.name} · {recommendation._count.quizQuestions} soal</p><h3 className="mt-2 text-base font-semibold">{recommendation.title}</h3><Link href={`/latihan/${recommendation.slug}`} className="btn btn-outline-primary btn-sm mt-4">Lihat latihan</Link></DashboardPanel>}
        {favorites.length>0&&<DashboardPanel title="Pelajaran sering dipelajari"><div className="dashboard-list">{favorites.map(([subject,count])=><div key={subject} className="dashboard-list-row"><span className="min-w-0 flex-1">{subject}</span><span className="text-slate-500">{count} paket</span></div>)}</div></DashboardPanel>}
        {!recommendation&&!favorites.length&&<DashboardPanel title="Rekomendasi latihan"><DashboardEmpty title="Pilih latihan sesuai kelas" action={<Link href="/bank-soal" className="btn btn-outline-primary btn-sm">Buka bank soal</Link>}/></DashboardPanel>}
      </div>
    </div>
  </div>;
}
