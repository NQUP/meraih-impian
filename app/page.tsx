import { SubmitButton } from "@/components/submit-button";
import { FilterForm } from "@/components/filter-form";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { prisma } from "@/lib/prisma";

const levelStyle: Record<string, { image?: string; description: string }> = {
  SD: { image: "/brand/levels/sd.webp", description: "Sekolah Dasar" },
  SMP: {
    image: "/brand/levels/smp.webp",
    description: "Sekolah Menengah Pertama",
  },
  SMA: {
    image: "/brand/levels/sma.webp",
    description: "Sekolah Menengah Atas",
  },
  SMK: {
    image: "/brand/levels/smk.webp",
    description: "Sekolah Menengah Kejuruan",
  },
};

function subjectIcon(name: string) {
  if (/matematika/i.test(name)) return "fa-calculator";
  if (/ipa|fisika|kimia|biologi/i.test(name)) return "fa-flask";
  if (/bahasa/i.test(name)) return "fa-language";
  if (/sejarah|ips|geografi/i.test(name)) return "fa-earth-asia";
  if (/informatika|komputer|tik/i.test(name)) return "fa-laptop-code";
  return "fa-book-open";
}

export default async function HomePage() {
  const [
    levels,
    subjects,
    quizCount,
    questionCount,
    tryoutCount,
    latest,
    settings,
  ] = await Promise.all([
    prisma.educationLevel.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { classes: true } } },
    }),
    prisma.subject.findMany({
      orderBy: { name: "asc" },
      take: 8,
      include: {
        educationLevel: true,
        class: true,
        _count: {
          select: {
            questions: { where: { status: "PUBLISHED" } },
          },
        },
      },
    }),
    prisma.quiz.count({
      where: { status: "PUBLISHED", type: "PRACTICE" },
    }),
    prisma.question.count({
      where: { status: "PUBLISHED" },
    }),
    prisma.quiz.count({
      where: { status: "PUBLISHED", type: "TRYOUT" },
    }),
    prisma.quiz.findMany({
      where: {
        status: "PUBLISHED",
        quizQuestions: {
          some: {},
          none: {
            question: {
              status: { not: "PUBLISHED" },
            },
          },
        },
      },
      include: {
        subject: {
          include: {
            educationLevel: true,
            class: true,
          },
        },
        _count: {
          select: { quizQuestions: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.siteSetting.findUnique({
      where: { id: "main" },
    }),
  ]);

  return (
    <>
      {/* ==================== POPUP DEMO ==================== */}

      <dialog
        id="popup-demo"
        aria-label="Informasi akun demo"
        className="fixed inset-0 m-auto max-h-[90dvh] w-[92vw] max-w-[550px] overflow-auto rounded-xl border-0 bg-white p-3 shadow-2xl backdrop:bg-black/50"
      >
        <form method="dialog" className="mb-2 flex justify-end">
          <button
            type="submit"
            className="btn-close"
            aria-label="Tutup popup"
          />
        </form>

        <Image
          src="/brand/demoacc.png"
          alt="Informasi akun demo Meraih Impian"
          width={1448}
          height={1086}
          className="h-auto w-full rounded-lg"
          priority
        />
      </dialog>

      <Script id="popup-demo-script" strategy="afterInteractive">
        {`
          (() => {
            const popup = document.getElementById("popup-demo");

            if (popup instanceof HTMLDialogElement && !popup.open) {
              popup.showModal();
            }
          })();
        `}
      </Script>

      {/* ==================== END POPUP DEMO ==================== */}

      {settings?.announcement && (
        <div
          className="alert alert-info mb-0 rounded-none border-0 text-center"
          role="status"
        >
          {settings.announcement}
        </div>
      )}

      <section className="mi-home-hero">
        <div className="site-container py-6 sm:py-9">
          <div className="mi-hero-panel grid overflow-hidden lg:grid-cols-[1.05fr_.95fr]">
            <div className="relative z-10 flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:px-12 lg:py-16">
              <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-teal-100">
                <i className="fa-solid fa-book-open" aria-hidden="true" />{" "}
                Materi dan latihan gratis SD–SMK
              </p>

              <h1 className="max-w-xl text-[2.45rem] font-bold leading-[1.12] tracking-[-.035em] text-white sm:text-5xl xl:text-[3.5rem]">
                Belajar lebih siap,{" "}
                <span className="text-[#ffdb8b]">raih impianmu.</span>
              </h1>

              <p className="mt-5 max-w-lg text-base leading-7 text-slate-100">
                Pahami materi lewat latihan soal, pembahasan, dan simulasi
                tryout. Persiapkan ujian dengan cara belajarmu sendiri.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/bank-soal" className="btn btn-warning btn-lg">
                  Mulai belajar{" "}
                  <i
                    className="fa-solid fa-arrow-right ms-2"
                    aria-hidden="true"
                  />
                </Link>

                <Link href="/materi" className="btn btn-outline-light btn-lg">
                  Pelajari materi
                </Link>
              </div>
            </div>

            <div className="mi-hero-visual relative min-h-64 overflow-hidden lg:min-h-[365px]">
              <Image
                src="/brand/study-hero.webp"
                alt="Dua pelajar sedang belajar bersama menggunakan buku dan laptop"
                fill
                sizes="(min-width: 1024px) 570px, 100vw"
                priority
                className="object-cover object-center"
              />
            </div>
          </div>

          <div className="mi-stat-strip grid grid-cols-3 gap-0">
            {[
              {
                label: "Soal tersedia",
                value: questionCount,
                icon: "fa-list-check",
              },
              {
                label: "Paket latihan",
                value: quizCount,
                icon: "fa-book-open",
              },
              {
                label: "Paket tryout",
                value: tryoutCount,
                icon: "fa-stopwatch",
              },
            ].map(({ label, value, icon }) => (
              <div className="mi-stat-item flex items-center gap-4" key={label}>
                <span className="hidden size-11 shrink-0 place-items-center rounded-xl bg-[#e8f5f2] text-teal-800 sm:grid">
                  <i aria-hidden="true" className={`fa-solid ${icon}`} />
                </span>

                <div>
                  <p className="text-xl font-bold tabular-nums text-slate-900">
                    {value.toLocaleString("id-ID")}
                  </p>

                  <p className="text-sm text-slate-600">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="site-container py-9 lg:py-12">
        <div className="mi-section-heading">
          <div>
            <h2>Belajar sesuai jenjang</h2>
            <p>Pilih tingkat pendidikan untuk menemukan latihan yang tepat.</p>
          </div>

          <Link href="/jenjang" className="mi-text-link">
            Lihat semua jenjang{" "}
            <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
          </Link>
        </div>

        {levels.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {levels.map((level) => {
              const style = levelStyle[level.name] ?? {
                description: level.description || "Jenjang pendidikan",
              };

              return (
                <Link
                  href={`/kelas?level=${level.id}`}
                  key={level.id}
                  className="mi-level-card group"
                >
                  <div className="flex items-center justify-between">
                    {style.image ? (
                      <span className="flex size-[104px] shrink-0 items-center justify-center overflow-hidden rounded-2xl">
                        <Image
                          src={style.image}
                          alt=""
                          width={168}
                          height={168}
                          className="size-[168px] max-w-none shrink-0 object-contain"
                        />
                      </span>
                    ) : (
                      <span className="grid size-[104px] shrink-0 place-items-center rounded-2xl bg-teal-100 text-3xl text-teal-800">
                        <i className="fa-solid fa-book" aria-hidden="true" />
                      </span>
                    )}

                    <i
                      className="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-teal-800"
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="mt-4 text-2xl font-bold text-slate-900">
                    {level.name}
                  </h3>

                  <p className="mt-1 text-sm text-slate-600">
                    {style.description}
                  </p>

                  <p className="mt-4 border-t border-slate-100 pt-3 text-xs font-semibold text-teal-800">
                    {level._count.classes} pilihan kelas
                  </p>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="empty mt-5">Jenjang pendidikan belum tersedia.</p>
        )}
      </section>

      <section className="mi-discovery-section">
        <div className="site-container py-9 lg:py-12">
          <div className="mi-section-heading">
            <div>
              <h2>Cari materi yang ingin kamu kuasai</h2>

              <p>Temukan latihan berdasarkan mata pelajaran atau topik.</p>
            </div>
          </div>

          <FilterForm
            action="/bank-soal"
            className="mt-5 flex flex-wrap items-stretch gap-2 sm:max-w-2xl"
          >
            <label className="sr-only" htmlFor="home-search">
              Cari materi atau paket soal
            </label>

            <input
              className="form-control min-w-0 flex-1"
              id="home-search"
              name="q"
              placeholder="Cari materi, misalnya Operasi Hitung"
            />

            <SubmitButton
              className="btn btn-primary shrink-0"
              pendingText="Memuat hasil…"
            >
              <i
                className="fa-solid fa-magnifying-glass mr-2"
                aria-hidden="true"
              />
              Cari latihan
            </SubmitButton>
          </FilterForm>

          {subjects.length ? (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {subjects.map((subject) => (
                <Link
                  href={`/bank-soal?subject=${subject.id}`}
                  key={subject.id}
                  className="mi-subject-card group flex items-start gap-3"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e8f5f2] text-lg text-teal-800">
                    <i
                      className={`fa-solid ${subjectIcon(subject.name)}`}
                      aria-hidden="true"
                    />
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3 className="break-words font-semibold text-slate-900">
                      {subject.name}
                    </h3>

                    <p className="mt-1 text-xs text-slate-600">
                      {subject.educationLevel.name}
                      {subject.class ? ` · ${subject.class.name}` : ""}
                    </p>

                    <p className="mt-2 text-xs font-semibold text-teal-800">
                      {subject._count.questions} soal
                    </p>
                  </div>

                  <i
                    className="fa-solid fa-chevron-right mt-1 text-xs text-slate-400 group-hover:text-teal-800"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          ) : (
            <p className="empty mt-5">Mata pelajaran belum tersedia.</p>
          )}
        </div>
      </section>

      <section className="site-container py-9 lg:py-12">
        <div className="mi-section-heading">
          <div>
            <h2>Paket latihan terbaru</h2>

            <p>Mulai dari materi yang sudah tersedia di Meraih Impian.</p>
          </div>

          <Link href="/bank-soal" className="mi-text-link">
            Lihat bank soal{" "}
            <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true" />
          </Link>
        </div>

        {latest.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((q) => (
              <article
                className="mi-course-card flex min-w-0 flex-col"
                key={q.id}
              >
                <div
                  className="mi-course-cover flex items-center justify-between gap-3"
                  data-level={q.subject.educationLevel.name}
                >
                  <div>
                    <p className="text-xs font-semibold">
                      {q.subject.educationLevel.name}
                      {q.subject.class ? ` · ${q.subject.class.name}` : ""}
                    </p>

                    <p className="mt-2 break-words text-xl font-bold">
                      {q.subject.name}
                    </p>
                  </div>

                  <i
                    className={`fa-solid ${subjectIcon(q.subject.name)} text-4xl opacity-60`}
                    aria-hidden="true"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`badge ${
                        q.type === "TRYOUT"
                          ? "text-bg-warning"
                          : "text-bg-primary"
                      }`}
                    >
                      {q.type === "TRYOUT" ? "Tryout" : "Latihan"}
                    </span>

                    <span className="text-xs font-medium text-emerald-700">
                      Gratis
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900">
                    <Link href={`/latihan/${q.slug}`}>{q.title}</Link>
                  </h3>

                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                    {q.description ?? q.subject.name}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="mb-4 flex flex-wrap gap-4 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                      <span>
                        <i
                          className="fa-solid fa-list-check mr-1.5 text-teal-800"
                          aria-hidden="true"
                        />
                        {q._count.quizQuestions} soal
                      </span>

                      <span>
                        <i
                          className="fa-regular fa-clock mr-1.5 text-teal-800"
                          aria-hidden="true"
                        />
                        {q.type === "TRYOUT"
                          ? `${q.durationMinutes} menit`
                          : "Tanpa timer"}
                      </span>
                    </div>

                    <Link
                      href={`/latihan/${q.slug}`}
                      className="btn btn-outline-primary w-full"
                    >
                      Lihat paket
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="empty mt-5">Paket belajar sedang disiapkan.</p>
        )}
      </section>

      <section className="site-container pb-12">
        <div className="mi-tryout-callout flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex min-w-0 items-start gap-4 sm:items-center">
            <span className="hidden size-16 shrink-0 place-items-center rounded-2xl bg-[#ffedbe] text-3xl text-[#9a5805] sm:grid">
              <i className="fa-solid fa-stopwatch" aria-hidden="true" />
            </span>

            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Ukur kesiapanmu sebelum ujian
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Kerjakan simulasi dengan batas waktu dan lihat hasil latihan
                untuk mengetahui materi yang perlu dipelajari kembali.
              </p>
            </div>
          </div>

          <Link href="/tryout" className="btn btn-primary shrink-0">
            Jelajahi tryout{" "}
            <i className="fa-solid fa-arrow-right ml-2" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
