import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";


const difficultyLabel: Record<number, string> = { 1: "Mudah", 2: "Sedang", 3: "Sulit" };
const difficultyStyle: Record<number, string> = { 1: "bg-emerald-50 text-emerald-600", 2: "bg-blue-50 text-blue-600", 3: "bg-rose-50 text-rose-600" };
const difficulties = [[1, "Mudah"], [2, "Sedang"], [3, "Sulit"]] as const;

export default async function QuestionBankPage({ searchParams }: { searchParams: Promise<{ q?: string; level?: string; class?: string; subject?: string; topic?: string; semester?: string; difficulty?: string | string[]; page?: string }> }) {
  const params = await searchParams;
  const rawPage=Number(params.page??1);
  const page=Number.isSafeInteger(rawPage)&&rawPage>0?Math.min(rawPage,10000):1;
  const limit = 8;
  const selectedDifficulty = (Array.isArray(params.difficulty) ? params.difficulty : params.difficulty ? [params.difficulty] : []).map(Number).filter((value) => [1, 2, 3].includes(value));
  const where: Prisma.QuizWhereInput = {
    status: "PUBLISHED",
    type: "PRACTICE",
    quizQuestions: {some:{},none:{question:{status:{not:"PUBLISHED"}}}},
    ...(params.subject ? { subjectId: params.subject } : {}),
    ...(params.topic ? { topicId: params.topic } : {}),
    ...(params.level || params.class ? {
      subject: {
        ...(params.level ? { educationLevelId: params.level } : {}),
        ...(params.class ? { classId: params.class } : {}),
      },
    } : {}),
    ...(["1","2"].includes(params.semester??"") ? {semester:Number(params.semester)} : {}),
    ...(params.q ? { OR: [{ title: { contains: params.q, mode: "insensitive" } }, { description: { contains: params.q, mode: "insensitive" } }, { subject: { name: { contains: params.q, mode: "insensitive" } } }] } : {}),
    ...(selectedDifficulty.length ? { quizQuestions: { none:{question:{status:{not:"PUBLISHED"}}}, some: { question: { difficulty: { in: selectedDifficulty } } } } } : {}),
  };
  const [levels, classes, subjects, topics, quizzes, total] = await Promise.all([
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.class.findMany({ orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }], include: { educationLevel: true } }),
    prisma.subject.findMany({ orderBy: { name: "asc" } }),
    prisma.topic.findMany({ where: params.topic ? { id: params.topic } : undefined, select: { id: true, name: true } }),
    prisma.quiz.findMany({
      where,
      include: {
        subject: { include: { educationLevel: true, class: true } },
        _count: { select: { quizQuestions: true } },
        quizQuestions: { take: 1, orderBy:{sortOrder:"asc"}, include: { question: { select: { id: true, difficulty: true } } } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.quiz.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const active = [
    params.level && levels.find((item) => item.id === params.level)?.name,
    params.class && classes.find((item) => item.id === params.class)?.name,
    params.subject && subjects.find((item) => item.id === params.subject)?.name,
    params.topic && topics.find((item) => item.id === params.topic)?.name,
  ].filter(Boolean) as string[];
  const pageHref = (nextPage: number) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (key === "page") return;
      if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
      else if (typeof value === "string") query.set(key, value);
    });
    query.set("page", String(nextPage));
    return `/bank-soal?${query}`;
  };

  return <div className="mx-auto w-full max-w-7xl px-5 py-8 lg:px-10">
    <p className="text-xs text-slate-400">Ruang belajar / Bank Soal</p>
    <div className="mt-5"><h1 className="text-3xl font-bold tracking-tight text-slate-900">Bank soal</h1><p className="mt-2 text-sm text-slate-500">Temukan latihan yang sesuai dengan tujuan belajarmu.</p></div>
    <div className="mt-8 grid min-w-0 gap-7 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="min-w-0">
        <form action="/bank-soal" className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-800">Filter soal</h2><Link href="/bank-soal" className="text-xs font-semibold text-blue-600">Reset</Link></div>
          {params.q && <input type="hidden" name="q" value={params.q} />}
          {params.topic && <input type="hidden" name="topic" value={params.topic} />}
          <label className="mt-5 block text-xs font-medium text-slate-600">Jenjang pendidikan<select name="level" defaultValue={params.level} className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500"><option value="">Semua jenjang</option>{levels.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label className="mt-4 block text-xs font-medium text-slate-600">Kelas<select name="class" defaultValue={params.class} className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500"><option value="">Semua kelas</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.educationLevel.name} · {item.name}</option>)}</select></label>
          <label className="mt-4 block text-xs font-medium text-slate-600">Mata pelajaran<select name="subject" defaultValue={params.subject} className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500"><option value="">Semua pelajaran</option>{subjects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label className="mt-4 block text-xs font-medium text-slate-600">Semester<select name="semester" defaultValue={params.semester} className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500"><option value="">Semua semester</option><option value="1">Semester 1</option><option value="2">Semester 2</option></select></label>
          <div className="mt-5"><p className="text-xs font-medium text-slate-600">Tingkat kesulitan</p><div className="mt-3 space-y-2 text-sm text-slate-500">{difficulties.map(([value, label]) => <label className="flex items-center gap-2" key={value}><input className="size-4 accent-blue-600" type="checkbox" name="difficulty" value={value} defaultChecked={selectedDifficulty.includes(value)} />{label}</label>)}</div></div>
          <button className="mt-6 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700" type="submit">Terapkan Filter</button>
        </form>
      </aside>
      <section className="min-w-0">
        <form action="/bank-soal" className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          {params.level && <input type="hidden" name="level" value={params.level} />}
          {params.class && <input type="hidden" name="class" value={params.class} />}
          {params.subject && <input type="hidden" name="subject" value={params.subject} />}
          {params.topic && <input type="hidden" name="topic" value={params.topic} />}
          {params.semester && <input type="hidden" name="semester" value={params.semester} />}
          {selectedDifficulty.map((value) => <input key={value} type="hidden" name="difficulty" value={value} />)}
          <input name="q" defaultValue={params.q} placeholder="Cari materi, mata pelajaran, atau paket soal..." className="min-w-0 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-blue-500" />
          <button className="w-full rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 sm:w-auto" type="submit">Cari Soal</button>
          <Link href="/favorit" className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 hover:border-blue-200 hover:text-blue-600"><i aria-hidden="true" className="fa-regular fa-heart" />Favorit Saya</Link>
        </form>
        <div className="mt-7 flex flex-wrap items-center gap-2"><strong className="mr-3 text-sm text-slate-700">{total} paket latihan ditemukan</strong>{active.map((label) => <span className="rounded-md bg-blue-50 px-3 py-1.5 text-xs text-blue-600" key={label}>{label}</span>)}</div>
        <div className="mt-6 grid min-w-0 gap-4 md:grid-cols-2">
          {quizzes.length ? quizzes.map((quiz) => {
            const difficulty = quiz.quizQuestions[0]?.question.difficulty ?? 2;
            return <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-5" key={quiz.id}>
              <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-50 font-bold text-blue-600"><i aria-hidden="true" className="fa-solid fa-book-open" /></span><span className="min-w-0 break-words text-[10px] font-bold uppercase tracking-wide text-slate-400">{quiz.subject.name} · {quiz.subject.class?.name ?? quiz.subject.educationLevel.name}</span></div><span className={`shrink-0 rounded px-2 py-1 text-[10px] font-semibold ${difficultyStyle[difficulty]}`}>{difficultyLabel[difficulty]}</span></div>
              <h2 className="mt-5 text-lg font-bold text-slate-800">{quiz.title}</h2>
              <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">{quiz.description ?? "Latihan terarah untuk menguatkan konsep dan strategi."}</p>
              <p className="mt-5 text-xs text-slate-400">{quiz._count.quizQuestions} soal · {quiz.type==="TRYOUT"?`${quiz.durationMinutes} menit`:"Tanpa batas waktu"}{quiz.premium?" · Premium":""}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><Link href={`/latihan/${quiz.slug}`} className="text-sm font-semibold text-blue-600">Mulai Latihan <span aria-hidden="true">→</span></Link></div>
            </article>;
          }) : <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 md:col-span-2">Belum ada paket latihan yang cocok. Coba atur ulang filter.</div>}
        </div>
        <nav className="mt-8 flex items-center justify-center gap-2 text-sm" aria-label="Halaman bank soal">
          {page > 1 && <Link aria-label="Halaman sebelumnya" href={pageHref(page - 1)} className="rounded-lg px-3 py-2 text-slate-500 hover:bg-white">←</Link>}
          {Array.from({ length: totalPages }, (_, index) => index + 1).slice(0, 5).map((number) => <Link href={pageHref(number)} key={number} aria-current={number === page ? "page" : undefined} className={`grid size-9 place-items-center rounded-lg ${number === page ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-white"}`}>{number}</Link>)}
          {page < totalPages && <Link aria-label="Halaman selanjutnya" href={pageHref(page + 1)} className="rounded-lg px-3 py-2 text-slate-500 hover:bg-white">→</Link>}
        </nav>
      </section>
    </div>
  </div>;
}
