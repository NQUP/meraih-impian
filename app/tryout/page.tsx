import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function TryoutPage() {
  const quizzes = await prisma.quiz.findMany({
    where: { status: "PUBLISHED",type:"TRYOUT",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}} },
    include: {
      subject: { include: { educationLevel: true, class: true } },
      _count: { select: { quizQuestions: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const totalQuestions = quizzes.reduce((total, quiz) => total + quiz._count.quizQuestions, 0);

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-7 sm:px-7 lg:px-10 lg:py-10">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-600 px-6 py-7 text-white shadow-xl shadow-blue-900/10 sm:px-9 sm:py-9 lg:px-11 lg:py-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 -z-10 size-64 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 right-1/4 -z-10 size-56 rounded-full bg-cyan-300/15 blur-2xl" />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-50">
              <i aria-hidden="true" className="fa-solid fa-bolt" />
              Persiapan ujian
            </span>
            <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem]">
              Siap hadapi ujian berikutnya?
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base sm:leading-7">
              Latihan dengan paket tryout pilihan dan ukur kesiapanmu sebelum hari ujian.
            </p>
            <Link
              href="#daftar-tryout"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-50 hover:shadow-md"
            >
              Lihat paket tryout
              <i aria-hidden="true" className="fa-solid fa-arrow-down text-xs" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <i aria-hidden="true" className="fa-solid fa-clipboard-list text-blue-100" />
              <p className="mt-4 text-2xl font-bold">{quizzes.length}</p>
              <p className="mt-1 text-xs text-blue-100">Paket tersedia</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <i aria-hidden="true" className="fa-solid fa-circle-question text-blue-100" />
              <p className="mt-4 text-2xl font-bold">{totalQuestions}</p>
              <p className="mt-1 text-xs text-blue-100">Soal latihan</p>
            </div>
          </div>
        </div>
      </section>

      <section id="daftar-tryout" className="mt-9 scroll-mt-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Mulai berlatih</p>
            <h2 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Paket tryout</h2>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500">
            {quizzes.length} paket
          </span>
        </div>

        {quizzes.length ? (
          <div className={`grid gap-4 ${quizzes.length === 1 ? "grid-cols-1" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
            {quizzes.map((quiz, index) => (
              <article
                className={`animate-rise-in group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg sm:p-6 ${quizzes.length === 1 ? "sm:flex sm:items-center sm:justify-between sm:gap-10" : ""}`}
                key={quiz.id}
                style={{ animationDelay: `${index * 70}ms` }}
              >
                <div className={quizzes.length === 1 ? "sm:max-w-3xl" : ""}>
                  <div className="flex items-center gap-2">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                      <i aria-hidden="true" className="fa-solid fa-book-open" />
                    </span>
                    <span className="min-w-0 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      {quiz.subject.name} · {quiz.subject.class?.name ?? quiz.subject.educationLevel.name}
                    </span>
                  </div>
                  <h3 className="mt-4 break-words text-lg font-bold leading-snug text-slate-900 sm:text-xl">
                    {quiz.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                    {quiz.description ?? "Latihan terarah untuk menguatkan pemahamanmu."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600">
                      <i aria-hidden="true" className="fa-solid fa-list-check text-blue-500" />
                      {quiz._count.quizQuestions} soal
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600">
                      <i aria-hidden="true" className="fa-regular fa-clock text-blue-500" />
                      {quiz.durationMinutes} menit
                    </span>
                  </div>
                </div>
                <Link
                  className={`mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md active:translate-y-0 ${quizzes.length === 1 ? "sm:mt-0 sm:shrink-0" : "w-full"}`}
                  href={`/latihan/${quiz.slug}`}
                >
                  Lihat detail
                  <i aria-hidden="true" className="fa-solid fa-arrow-right text-xs" />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-600">
              <i aria-hidden="true" className="fa-solid fa-book-open" />
            </span>
            <h3 className="mt-4 font-semibold text-slate-800">Belum ada paket tryout</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Paket baru akan muncul di sini saat sudah tersedia. Sementara itu, kamu bisa mulai dari bank soal.
            </p>
            <Link className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700" href="/bank-soal">
              Jelajahi bank soal
              <i aria-hidden="true" className="fa-solid fa-arrow-right text-xs" />
            </Link>
          </div>
        )}
      </section>

      <aside className="mt-7 flex flex-col gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-blue-600 shadow-sm">
            <i aria-hidden="true" className="fa-solid fa-magnifying-glass" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-800">Ingin latihan yang lebih spesifik?</h2>
            <p className="mt-1 text-sm leading-5 text-slate-500">Cari soal berdasarkan jenjang, kelas, mata pelajaran, dan topik.</p>
          </div>
        </div>
        <Link className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-50" href="/bank-soal">
          Buka Bank Soal
          <i aria-hidden="true" className="fa-solid fa-arrow-right text-xs" />
        </Link>
      </aside>
    </div>
  );
}
