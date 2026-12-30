import {tryoutStatus,wibMonth} from "@/lib/tryout";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

const wib=(d:Date)=>d.toLocaleString("id-ID",{timeZone:"Asia/Jakarta",dateStyle:"medium",timeStyle:"short"})+" WIB";
const statusLabels={OPEN:"Dapat diikuti",UPCOMING:"Akan datang",ENDED:"Selesai"};
export default async function TryoutPage({searchParams}:{searchParams:Promise<{month?:string;status?:string}>}) {
  const params=await searchParams;const now=new Date();const calendar=wibMonth(params.month,now);
  const status=["OPEN","UPCOMING","ENDED"].includes(params.status??"")?params.status:"ALL";
  const allQuizzes = await prisma.quiz.findMany({
    where: { status: "PUBLISHED",type:"TRYOUT",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}} },
    include: {
      subject: { include: { educationLevel: true, class: true } },
      _count: { select: { quizQuestions: true } },
    },
    orderBy: [{ startsAt: "asc" },{createdAt:"desc"}],
  });
  const quizzes=allQuizzes.filter(q=>status==="ALL"||tryoutStatus(q,now)===status).sort((a,b)=>["OPEN","UPCOMING","ENDED"].indexOf(tryoutStatus(a,now))-["OPEN","UPCOMING","ENDED"].indexOf(tryoutStatus(b,now)));
  const scheduled=allQuizzes.flatMap(q=>[{date:q.startsAt,label:"Mulai",q},{date:q.endsAt,label:"Berakhir",q}].filter((e):e is {date:Date;label:string;q:typeof q}=>!!e.date&&e.date>=calendar.start&&e.date<calendar.end)).sort((a,b)=>a.date.getTime()-b.date.getTime());
  const monthHref=(m:string)=>`/tryout?month=${m}&status=${status}#jadwal-tryout`;
  const totalQuestions = allQuizzes.reduce((total, quiz) => total + quiz._count.quizQuestions, 0);

  return (
    <div className="site-container py-7 lg:py-9">
      <section className="mi-workspace-banner px-6 py-7 text-white sm:px-9 sm:py-9 lg:px-11 lg:py-10">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-end">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold">
              Tryout dan simulasi ujian
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-teal-100 sm:text-base sm:leading-7">
              Ikuti paket tryout gratis dan ukur kesiapanmu sebelum hari ujian.
            </p>
            <Link
              href="#daftar-tryout"
              className="btn btn-warning mt-6"
            >
              Lihat paket tryout
              <i aria-hidden="true" className="fa-solid fa-arrow-down ml-2 text-xs" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-white/15 bg-white/10 p-4">
              <i aria-hidden="true" className="fa-solid fa-clipboard-list text-teal-100" />
              <p className="mt-4 text-2xl font-bold">{allQuizzes.length}</p>
              <p className="mt-1 text-xs text-teal-100">Paket tersedia</p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/10 p-4">
              <i aria-hidden="true" className="fa-solid fa-circle-question text-teal-100" />
              <p className="mt-4 text-2xl font-bold">{totalQuestions}</p>
              <p className="mt-1 text-xs text-teal-100">Soal latihan</p>
            </div>
          </div>
        </div>
      </section>

      <section id="jadwal-tryout" className="mi-workspace-card mt-7 p-5 sm:p-6 scroll-mt-6">
       <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Jadwal tryout</h2><div className="flex items-center gap-2"><Link className="btn btn-outline-secondary btn-sm" href={monthHref(calendar.previous)} aria-label="Bulan sebelumnya">‹</Link><strong className="text-sm">{calendar.start.toLocaleDateString("id-ID",{month:"long",year:"numeric",timeZone:"Asia/Jakarta"})}</strong><Link className="btn btn-outline-secondary btn-sm" href={monthHref(calendar.next)} aria-label="Bulan berikutnya">›</Link></div></div>
       {scheduled.length?<ul className="mt-4 divide-y divide-slate-200 pl-0">{scheduled.map(e=><li key={e.q.id+e.label} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="text-xs font-semibold text-teal-800">{e.label} · {wib(e.date)}</p><Link className="font-semibold text-slate-800" href={`/latihan/${e.q.slug}`}>{e.q.title}</Link></div><span className="text-xs text-slate-500">{e.q.subject.name}</span></li>)}</ul>:<p className="mt-4 text-sm text-slate-500">Tidak ada jadwal mulai atau berakhir pada bulan ini. Paket tanpa jadwal tetap tersedia di bawah.</p>}
      </section>
      <section id="daftar-tryout" className="mt-9 scroll-mt-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Paket tryout</h2>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500">
            {quizzes.length} paket
          </span>
        </div>

        <nav aria-label="Status tryout" className="mb-5 flex flex-wrap gap-2">{[["ALL","Semua"],["OPEN","Dapat diikuti"],["UPCOMING","Akan datang"],["ENDED","Selesai"]].map(([key,label])=><Link key={key} href={`/tryout?month=${calendar.month}&status=${key}#daftar-tryout`} className={`btn btn-sm ${status===key?"btn-primary":"btn-outline-secondary"}`} aria-current={status===key?"page":undefined}>{label}</Link>)}</nav>
        {quizzes.length ? (
          <div className={`grid gap-4 ${quizzes.length === 1 ? "grid-cols-1" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
            {quizzes.map((quiz) => (
              <article
                className={`mi-course-card group p-5 sm:p-6 ${quizzes.length === 1 ? "sm:flex sm:items-center sm:justify-between sm:gap-10" : ""}`}
                key={quiz.id}
              >
                <div className={quizzes.length === 1 ? "sm:max-w-3xl" : ""}>
                  <div className="flex items-center gap-2">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700 transition group-hover:bg-teal-700 group-hover:text-white">
                      <i aria-hidden="true" className="fa-solid fa-book-open" />
                    </span>
                    <span className="min-w-0 text-xs font-semibold text-slate-600">
                      {quiz.subject.name} · {quiz.subject.class?.name ?? quiz.subject.educationLevel.name}
                    </span>
                  </div>
                  <span className="badge text-bg-light mt-3">{statusLabels[tryoutStatus(quiz,now)]}</span><h3 className="mt-4 break-words text-lg font-bold leading-snug text-slate-900 sm:text-xl">
                    {quiz.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                    {quiz.description ?? "Latihan terarah untuk menguatkan pemahamanmu."}
                  </p>
                  {(quiz.startsAt||quiz.endsAt)&&<div className="mt-3 text-xs text-slate-600 space-y-1">{quiz.startsAt&&<p>Mulai: {wib(quiz.startsAt)}</p>}{quiz.endsAt&&<p>Berakhir: {wib(quiz.endsAt)}</p>}</div>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600">
                      <i aria-hidden="true" className="fa-solid fa-list-check text-teal-700" />
                      {quiz._count.quizQuestions} soal
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600">
                      <i aria-hidden="true" className="fa-regular fa-clock text-teal-700" />
                      {quiz.durationMinutes} menit
                    </span>
                  </div>
                </div>
                <Link
                  className={`btn btn-primary mt-5 ${quizzes.length === 1 ? "sm:mt-0 sm:shrink-0" : "w-full"}`}
                  href={`/latihan/${quiz.slug}`}
                >
                  Lihat detail
                  <i aria-hidden="true" className="fa-solid fa-arrow-right text-xs" />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-lg bg-teal-50 text-teal-700">
              <i aria-hidden="true" className="fa-solid fa-book-open" />
            </span>
            <h3 className="mt-4 font-semibold text-slate-800">Tidak ada paket pada filter ini</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Paket baru akan muncul di sini saat sudah tersedia. Sementara itu, kamu bisa mulai dari bank soal.
            </p>
            <Link className="btn btn-outline-primary mt-5" href="/bank-soal">
              Jelajahi bank soal
              <i aria-hidden="true" className="fa-solid fa-arrow-right text-xs" />
            </Link>
          </div>
        )}
      </section>

      <aside className="mt-7 flex flex-col gap-4 mi-workspace-card p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-teal-700">
            <i aria-hidden="true" className="fa-solid fa-magnifying-glass" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-800">Ingin latihan yang lebih spesifik?</h2>
            <p className="mt-1 text-sm leading-5 text-slate-500">Cari soal berdasarkan jenjang, kelas, mata pelajaran, dan topik.</p>
          </div>
        </div>
        <Link className="btn btn-outline-secondary shrink-0" href="/bank-soal">
          Buka Bank Soal
          <i aria-hidden="true" className="fa-solid fa-arrow-right text-xs" />
        </Link>
      </aside>
    </div>
  );
}
