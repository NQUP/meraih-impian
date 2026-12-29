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
  const [user, completedAttempts, activeAttempt, quizzes] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: session.id }, include: { educationLevel: true, class: true } }),
    prisma.quizAttempt.findMany({ where: { userId: session.id, status: "COMPLETED", OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:new Date()}}}] }, include: { quiz: { include: { subject: true } } }, orderBy: { completedAt: "desc" }, take: 100 }),
    prisma.quizAttempt.findFirst({ where: { userId: session.id, status: "IN_PROGRESS" }, include: { quiz: { include: { subject: true, _count: { select: { quizQuestions: true } } } }, answers: true }, orderBy: { updatedAt: "desc" } }),
    prisma.quiz.findMany({ where: { status: "PUBLISHED", type:"PRACTICE",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}} }, include: { subject: true, _count: { select: { quizQuestions: true } } }, take: 1, orderBy: { createdAt: "desc" } }),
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
  const recommendation = quizzes[0];
  const completedToday = completedAttempts.filter((attempt) => attempt.completedAt && dayKey(attempt.completedAt) === dayKey(now)).reduce((total, attempt) => total + attempt.totalCount, 0);
  const target = user.dailyGoal;

  return <div className="mx-auto w-full max-w-7xl px-5 py-8 lg:px-10"><div className="flex items-start justify-between"><div><p className="text-xs text-slate-400">Ruang belajar / Dashboard</p><h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900">Halo, {user.name.split(" ")[0]}.</h1><p className="mt-2 text-sm text-slate-500">Langkah kecil hari ini, lebih dekat ke impianmu.</p></div><div className="hidden text-right text-xs text-slate-500 sm:block"><strong className="block text-slate-800">{user.name}</strong>{user.educationLevel?.name ?? "Siswa"} · {user.class?.name ?? "Kelas belum dipilih"}</div></div>
    <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_250px]"><div><section className="rounded-3xl bg-gradient-to-br from-indigo-700 via-blue-600 to-cyan-600 p-7 text-white shadow-lg"><span className="rounded-md bg-blue-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wide">{activeAttempt ? "Lanjutkan belajar" : "Mulai belajar"}</span><div className="mt-4 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><h2 className="text-2xl font-bold">{activeAttempt?.quiz.title ?? "Pilih latihan yang tepat untukmu"}</h2><p className="mt-2 text-sm text-blue-100">{activeAttempt ? `${activeAttempt.quiz.subject.name} · ${activeAttempt.answers.filter(a=>a.selectedLabel).length} dari ${activeAttempt.quiz._count.quizQuestions} soal terjawab` : "Temukan paket latihan dan mulai dengan satu langkah."}</p></div><Link href={activeAttempt ? `/latihan/${activeAttempt.quiz.slug}/kerjakan?attempt=${activeAttempt.id}` : "/bank-soal"} className="rounded-xl bg-white px-5 py-3 text-center text-sm font-semibold text-blue-700 hover:bg-blue-50">{activeAttempt ? "Lanjutkan →" : "Pilih latihan →"}</Link></div></section>
      <div className="mt-7 grid gap-4 sm:grid-cols-3">{[["▤", "Soal dikerjakan", totalQuestions.toLocaleString("id-ID"), "+20 vs minggu lalu"], ["✓", "Jawaban benar", totalCorrect.toLocaleString("id-ID"), `${accuracy}% akurasi`], ["◷", "Waktu belajar", formatMinutes(totalMinutes), "+45 menit minggu ini"]].map(([icon, label, value, note]) => <article key={label} className="rounded-xl border border-slate-200 bg-white p-5"><span className="text-blue-600">{icon}</span><p className="mt-3 text-xs text-slate-500">{label}</p><strong className="mt-1 block text-2xl tracking-tight text-slate-900">{value}</strong><p className="mt-2 text-xs text-emerald-600">{note}</p></article>)}</div>
      <section className="mt-7 rounded-xl border border-slate-200 bg-white p-6"><div className="flex items-center justify-between"><h2 className="font-semibold text-slate-800">Ritme belajarmu</h2><span className="rounded-md bg-slate-50 px-3 py-1 text-xs text-slate-500">Minggu ini</span></div><div className="mt-8 flex h-36 items-end justify-between gap-3">{rhythm.map((item) => <div className="flex flex-1 flex-col items-center gap-2" key={item.label}><span className="w-full max-w-8 rounded-t-md bg-blue-100" style={{ height: `${Math.max(20, (item.count / rhythmMax) * 100)}%`, backgroundColor: item.count === rhythmMax && item.count > 0 ? "#2563eb" : undefined }} /><small className="text-[10px] text-slate-400">{item.label}</small></div>)}</div></section>
      <section className="mt-7 rounded-xl border border-slate-200 bg-white p-6"><div className="flex items-center justify-between"><h2 className="font-semibold text-slate-800">Riwayat latihan terakhir</h2><Link href="/hasil" className="text-xs font-semibold text-blue-600">Lihat semua →</Link></div>{completedAttempts.length ? <div className="mt-4 divide-y divide-slate-100">{completedAttempts.slice(0, 4).map((attempt) => <Link href={`/hasil/${attempt.id}`} key={attempt.id} className="flex items-center justify-between gap-4 py-4 hover:bg-slate-50"><div><strong className="block text-sm text-slate-800">{attempt.quiz.title}</strong><span className="text-xs text-slate-400">{attempt.quiz.subject.name} · {attempt.completedAt?.toLocaleDateString("id-ID")}</span></div><span className="rounded-md bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-600">{Math.round(attempt.score)}</span></Link>)}</div> : <p className="mt-4 text-sm text-slate-500">Belum ada latihan selesai. <Link className="font-semibold text-blue-600" href="/bank-soal">Mulai sekarang</Link>.</p>}</section></div>
      <aside className="space-y-6"><section className="rounded-xl border border-slate-200 bg-white p-5"><span className="text-sm text-blue-600">◎</span><h2 className="mt-3 font-semibold text-slate-800">Target harian</h2><span className="mt-2 inline-block rounded bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">Aktivitas hari ini</span><strong className="mt-5 block text-2xl text-slate-900">{Math.min(completedToday, target)} / {target} soal</strong><div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.min((completedToday / target) * 100, 100)}%` }} /></div><p className="mt-3 text-xs leading-5 text-slate-500">Tinggal {Math.max(target - completedToday, 0)} soal lagi. Kamu pasti bisa!</p></section>
        <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-800">Mata pelajaran favorit</h2><div className="mt-4 space-y-4">{(favorites.length ? favorites : [["Belum ada data", 0]]).map(([subject, count]) => <div className="flex items-center gap-3" key={subject}><span className="grid size-8 place-items-center rounded-lg bg-blue-50 text-blue-600">▤</span><div><strong className="block text-sm text-slate-700">{subject}</strong><span className="text-xs text-slate-400">{count} paket dipelajari</span></div></div>)}</div></section>
        {recommendation && <section className="rounded-xl bg-blue-50 p-5"><p className="text-[10px] font-bold uppercase tracking-wide text-blue-600">Pilihan untukmu</p><h2 className="mt-2 text-xl font-bold leading-snug text-slate-800">{recommendation.title}</h2><p className="mt-3 text-xs text-slate-500">{recommendation._count.quizQuestions} soal · {recommendation.durationMinutes} menit</p><Link href={`/latihan/${recommendation.slug}`} className="mt-5 block rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-blue-700">Mulai Latihan →</Link></section>}</aside></div></div>;
}
