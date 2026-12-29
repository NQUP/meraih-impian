import Link from "next/link";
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
  const [user, completedAttempts, activeAttempt] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: session.id }, include: { educationLevel: true, class: true } }),
    prisma.quizAttempt.findMany({ where: { userId: session.id, status: "COMPLETED", OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:new Date()}}}] }, include: { quiz: { include: { subject: true } } }, orderBy: { completedAt: "desc" }, take: 100 }),
    prisma.quizAttempt.findFirst({ where: { userId: session.id, status: "IN_PROGRESS" }, include: { quiz: { include: { subject: true, _count: { select: { quizQuestions: true } } } }, answers: true }, orderBy: { updatedAt: "desc" } }),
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
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(now.getDate() - (6 - dayIndex));
    const label = new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date);
    const count = completedAttempts.filter((attempt) => attempt.completedAt && dayKey(attempt.completedAt) === dayKey(date)).length;
    return { label, count };
  });
  const rhythmMax = Math.max(...rhythm.map((item) => item.count), 1);
  const recommendation = await prisma.quiz.findFirst({
    where:{status:"PUBLISHED",type:"PRACTICE",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}},
      ...(user.educationLevelId||user.classId ? {subject:{...(user.educationLevelId?{educationLevelId:user.educationLevelId}:{}),...(user.classId?{OR:[{classId:user.classId},{classId:null}]}:{})}}:{})},
    include:{subject:true,_count:{select:{quizQuestions:true}}},orderBy:{createdAt:"desc"}
  });
  const completedToday = completedAttempts.filter((attempt) => attempt.completedAt && dayKey(attempt.completedAt) === dayKey(now)).reduce((total, attempt) => total + attempt.totalCount, 0);
  const target = user.dailyGoal;

  const goalPercent = target > 0 ? Math.min(100,Math.round(completedToday / target * 100)) : 0;
  const dateLabel = new Intl.DateTimeFormat("id-ID", { weekday:"long", day:"numeric", month:"long", year:"numeric", timeZone:"Asia/Jakarta" }).format(now);
  const stats = [
    { label:"Soal dikerjakan", value:totalQuestions.toLocaleString("id-ID"), note:"Dari latihan selesai", icon:"fa-list-check", color:"bg-teal-100 text-teal-800" },
    { label:"Jawaban benar", value:totalCorrect.toLocaleString("id-ID"), note:`${accuracy}% akurasi`, icon:"fa-circle-check", color:"bg-emerald-100 text-emerald-800" },
    { label:"Waktu belajar", value:formatMinutes(totalMinutes), note:"Total waktu latihan", icon:"fa-clock", color:"bg-amber-100 text-amber-800" },
  ];

  return <div className="mx-auto w-full max-w-7xl px-5 py-7 lg:px-8">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-sm text-slate-500">{dateLabel}</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Halo, {user.name.split(" ")[0]}!</h1><p className="mt-1 text-sm text-slate-600">Mau belajar apa hari ini?</p></div>
      <Link href="/profil" className="flex min-w-0 items-center gap-3 rounded-xl border border-[#dce6e6] bg-white p-3 hover:border-teal-300">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal-100 text-lg font-bold text-teal-800">{user.name.slice(0,1).toUpperCase()}</span>
        <div className="min-w-0"><strong className="block max-w-40 truncate text-sm">{user.name}</strong><p className="text-xs text-slate-500">{user.educationLevel?.name ?? "Siswa"} · {user.class?.name ?? "Pilih kelas"}</p></div><i className="fa-solid fa-chevron-right text-xs text-slate-400" aria-hidden="true"/>
      </Link>
    </header>

    <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-5">
        <section className="mi-workspace-banner relative overflow-hidden p-6 sm:p-7">
          <div className="relative z-10 max-w-[38rem]">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-teal-100"><i className="fa-solid fa-book-open" aria-hidden="true"/>{activeAttempt ? "Lanjutkan latihan" : "Ruang belajar"}</p>
            <h2 className="text-2xl font-bold leading-tight text-white">{activeAttempt?.quiz.title ?? "Siap latihan hari ini?"}</h2>
            <p className="mt-2 max-w-lg text-sm leading-6 text-teal-50">{activeAttempt ? `${activeAttempt.quiz.subject.name} · ${activeAttempt.answers.filter(a=>a.selectedLabel).length} dari ${activeAttempt.quiz._count.quizQuestions} soal terjawab` : "Pilih materi sesuai kelasmu dan pelajari pembahasan setelah mengerjakan soal."}</p>
            <Link href={activeAttempt ? `/latihan/${activeAttempt.quiz.slug}/kerjakan?attempt=${activeAttempt.id}` : "/bank-soal"} className="btn btn-warning mt-5">{activeAttempt ? "Lanjutkan latihan" : "Buka bank soal"} <i className="fa-solid fa-arrow-right ml-2" aria-hidden="true"/></Link>
          </div>
          <i className="fa-solid fa-book-open-reader pointer-events-none absolute -bottom-7 -right-2 hidden text-[10rem] text-[#ffffff0d] sm:block" aria-hidden="true"/>
        </section>

        <section aria-label="Ringkasan belajar" className="grid gap-3 sm:grid-cols-3">
          {stats.map(({icon,label,value,note,color})=><article key={label} className="mi-workspace-card p-4 sm:p-5"><span className={`grid size-10 place-items-center rounded-xl ${color}`}><i className={`fa-solid ${icon}`} aria-hidden="true"/></span><p className="mt-3 text-sm text-slate-600">{label}</p><strong className="mt-1 block text-2xl font-bold tabular-nums tracking-tight text-slate-900">{value}</strong><p className="mt-2 text-xs text-slate-500">{note}</p></article>)}
        </section>

        <section className="mi-workspace-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Aktivitas belajar</h2><p className="mt-1 text-xs text-slate-500">Latihan selesai dalam 7 hari terakhir</p></div><Link href="/perkembangan" className="btn btn-outline-primary btn-sm">Lihat progres</Link></div>
          <div className="mt-5 grid h-40 grid-cols-7 items-end gap-2 border-b border-slate-200 pb-2 sm:gap-5">{rhythm.map((item,i)=><div className="flex h-full min-w-0 flex-col items-center justify-end gap-1.5" key={i}><span className="text-xs tabular-nums text-slate-600">{item.count}</span><div className="w-full max-w-10 rounded-t bg-teal-700" style={{height:`${Math.max(2,(item.count/rhythmMax)*105)}px`,backgroundColor:item.count>0?"#176c73":"#dce6e6"}}/><small className="text-[11px] text-slate-600 sm:text-xs">{item.label}</small></div>)}</div>
        </section>

        <section className="mi-workspace-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Riwayat latihan</h2><Link href="/hasil" className="btn btn-outline-primary btn-sm">Lihat semua</Link></div>
          {completedAttempts.length ? <div className="mt-3 divide-y divide-slate-100">{completedAttempts.slice(0,4).map(attempt=><Link key={attempt.id} href={`/hasil/${attempt.id}`} className="flex min-w-0 items-center justify-between gap-3 py-4 hover:bg-slate-50"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-800"><i className="fa-solid fa-file-circle-check" aria-hidden="true"/></span><div className="min-w-0 flex-1"><strong className="block break-words text-sm">{attempt.quiz.title}</strong><span className="text-xs text-slate-500">{attempt.quiz.subject.name} · {attempt.completedAt?.toLocaleDateString("id-ID")}</span></div><span className="badge text-bg-light">{Math.round(attempt.score)}</span></Link>)}</div> :
          <div className="mt-4 rounded-xl bg-[#f2f7f5] p-5 text-center"><i className="fa-regular fa-clipboard text-2xl text-teal-700" aria-hidden="true"/><p className="mt-2 text-sm font-semibold">Belum ada latihan selesai</p><p className="mt-1 text-sm text-slate-600">Hasil latihanmu akan muncul di sini setelah selesai.</p><Link href="/bank-soal" className="btn btn-outline-primary btn-sm mt-4">Mulai latihan</Link></div>}
        </section>
      </div>

      <aside className="min-w-0 space-y-5">
        <section className="mi-workspace-card p-5">
          <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold">Target harian</h2><span className="grid size-10 place-items-center rounded-full bg-amber-100 text-amber-800"><i className="fa-solid fa-bullseye" aria-hidden="true"/></span></div>
          <div className="mt-4 flex items-end gap-1"><strong className="text-3xl font-bold tabular-nums text-slate-900">{Math.min(completedToday,target)}</strong><span className="mb-1 text-sm text-slate-500">/ {target} soal</span></div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#e3eeea]" role="progressbar" aria-label="Progres target harian" aria-valuenow={goalPercent} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-teal-700" style={{width:`${goalPercent}%`}}/></div>
          <p className="mt-3 text-sm leading-6 text-slate-600">{goalPercent>=100?"Target hari ini tercapai.":`Tersisa ${Math.max(target-completedToday,0)} soal untuk mencapai target.`}</p>
          <Link href="/profil" className="mi-text-link mt-3 text-sm">Atur target <i className="fa-solid fa-chevron-right text-xs" aria-hidden="true"/></Link>
        </section>
        <section className="mi-workspace-card p-5"><h2 className="text-lg font-bold">Akses cepat</h2><div className="mt-3 grid gap-2">
          {[["Bank soal","/bank-soal","fa-book-open"],["Materi belajar","/materi?"+new URLSearchParams({level:user.educationLevelId??"",class:user.classId??""}),"fa-book"],["Tryout","/tryout","fa-stopwatch"],["Soal favorit","/favorit","fa-heart"]].map(([label,href,icon])=><Link key={href} href={href} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm font-medium hover:border-teal-300"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-800"><i className={`fa-solid ${icon}`} aria-hidden="true"/></span>{label}<i className="fa-solid fa-chevron-right ml-auto text-xs text-slate-400" aria-hidden="true"/></Link>)}
        </div></section>
        {recommendation && <section className="mi-course-card"><div className="mi-course-cover flex items-center justify-between gap-3"><div><p className="text-xs font-semibold">Paket latihan terbaru</p><h2 className="mt-1 font-bold">{recommendation.subject.name}</h2></div><i className="fa-solid fa-book text-3xl opacity-60" aria-hidden="true"/></div><div className="p-5"><h3 className="font-bold leading-snug text-slate-900">{recommendation.title}</h3><p className="mt-2 text-sm text-slate-600">{recommendation._count.quizQuestions} soal · Tanpa timer</p><Link href={`/latihan/${recommendation.slug}`} className="btn btn-primary mt-4 w-full">Lihat latihan</Link></div></section>}
        {favorites.length>0&&<section className="mi-workspace-card p-5"><h2 className="font-bold">Mata pelajaran sering dipelajari</h2><div className="mt-4 divide-y divide-slate-100">{favorites.map(([subject,count])=><div key={subject} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="font-medium">{subject}</span><span className="text-slate-500">{count} paket</span></div>)}</div></section>}
      </aside>
    </div>
  </div>;
}
