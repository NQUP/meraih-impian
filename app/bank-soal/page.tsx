import Link from "next/link";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";


const difficultyLabel: Record<number, string> = { 1: "Mudah", 2: "Sedang", 3: "Sulit" };
const difficultyStyle: Record<number, string> = { 1: "bg-emerald-50 text-emerald-600", 2: "bg-teal-50 text-teal-700", 3: "bg-rose-50 text-rose-600" };
const difficulties = [[1, "Mudah"], [2, "Sedang"], [3, "Sulit"]] as const;

export default async function QuestionBankPage({ searchParams }: { searchParams: Promise<{ q?: string; level?: string; class?: string; subject?: string; topic?: string; semester?: string; curriculum?:string; difficulty?: string | string[]; page?: string }> }) {
  const raw = await searchParams;
  const uuid = (value:unknown) => z.string().uuid().safeParse(value).success ? String(value) : undefined;
  const params = { ...raw, q: typeof raw.q === "string" ? raw.q.trim().slice(0,100) : undefined,
    curriculum:typeof raw.curriculum==="string"?raw.curriculum.trim().slice(0,80):undefined,level: uuid(raw.level), class: uuid(raw.class), subject: uuid(raw.subject), topic: uuid(raw.topic) };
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
    ...(params.curriculum?{curriculum:params.curriculum}:{}),
    ...(params.q ? { OR: [{ title: { contains: params.q, mode: "insensitive" } }, { description: { contains: params.q, mode: "insensitive" } }, { subject: { name: { contains: params.q, mode: "insensitive" } } }, {topic:{name:{contains:params.q,mode:"insensitive"}}}] } : {}),
    ...(selectedDifficulty.length ? { quizQuestions: { none:{question:{status:{not:"PUBLISHED"}}}, some: { question: { difficulty: { in: selectedDifficulty } } } } } : {}),
  };
  const [levels, classes, subjects, topics, quizzes, total, curricula] = await Promise.all([
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.class.findMany({ orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }], include: { educationLevel: true } }),
    prisma.subject.findMany({ orderBy: { name: "asc" }, include:{educationLevel:true,class:true} }),
    prisma.topic.findMany({ where: params.subject ? {subjectId:params.subject} : undefined, select: { id: true, name: true, subject:{select:{name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}}} }, orderBy:{name:"asc"},take:1000 }),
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
    prisma.quiz.findMany({where:{status:"PUBLISHED",type:"PRACTICE",curriculum:{not:null}},select:{curriculum:true},distinct:["curriculum"],orderBy:{curriculum:"asc"}}),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const active = [
    params.level && levels.find((item) => item.id === params.level)?.name,
    params.class && classes.find((item) => item.id === params.class)?.name,
    params.subject && subjects.find((item) => item.id === params.subject)?.name,
    params.topic && topics.find((item) => item.id === params.topic)?.name,
    params.curriculum,params.semester&&["1","2"].includes(params.semester)?"Semester "+params.semester:null,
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

  return <div className="site-container py-7 lg:py-9">
    <section className="mi-catalog-heading flex flex-wrap items-center justify-between gap-5">
      <div><h1 className="text-3xl font-bold tracking-tight text-slate-900">Bank soal</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Temukan latihan sesuai jenjang, kelas, mata pelajaran, dan tingkat kesulitan.</p></div>
      <div className="flex flex-wrap items-center gap-3"><Link className="btn btn-primary" href="/latihan/acak"><i className="fa-solid fa-shuffle mr-2" aria-hidden="true"/>Latihan acak</Link><div className="flex items-center gap-3 rounded-xl bg-white p-3"><span className="grid size-11 place-items-center rounded-xl bg-teal-100 text-teal-800"><i className="fa-solid fa-book-open" aria-hidden="true"/></span><div><strong className="block text-xl font-bold tabular-nums">{total}</strong><span className="text-xs text-slate-600">Paket ditemukan</span></div></div></div>
    </section>
    <div className="mt-8 grid min-w-0 gap-5 lg:grid-cols-[245px_minmax(0,1fr)]">
      <aside className="min-w-0">
        <form action="/bank-soal" className="mi-workspace-card p-5">
          <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-800">Filter soal</h2><Link href="/bank-soal" className="btn btn-outline-secondary btn-sm">Reset</Link></div>
          {params.q && <input type="hidden" name="q" value={params.q} />}
          <label className="mt-5 block text-sm font-medium text-slate-700">Jenjang pendidikan<select name="level" defaultValue={params.level} className="form-select mt-2 w-full"><option value="">Semua jenjang</option>{levels.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label className="mt-4 block text-sm font-medium text-slate-700">Kelas<select name="class" defaultValue={params.class} className="form-select mt-2 w-full"><option value="">Semua kelas</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.educationLevel.name} · {item.name}</option>)}</select></label>
          <label className="mt-4 block text-sm font-medium text-slate-700">Mata pelajaran<select name="subject" defaultValue={params.subject} className="form-select mt-2 w-full"><option value="">Semua pelajaran</option>{subjects.map((item) => <option key={item.id} value={item.id}>{item.educationLevel.name} · {item.class?.name??"Umum"} · {item.name}</option>)}</select></label>
          <label className="mt-4 block text-sm font-medium text-slate-700">Topik<select name="topic" defaultValue={params.topic??""} className="form-select mt-2 w-full"><option value="">Semua topik</option>{topics.map(t=><option value={t.id} key={t.id}>{t.subject.educationLevel.name} · {t.subject.class?.name??"Umum"} · {t.name}</option>)}</select></label>
          <label className="mt-4 block text-sm font-medium text-slate-700">Semester<select name="semester" defaultValue={params.semester} className="form-select mt-2 w-full"><option value="">Semua semester</option><option value="1">Semester 1</option><option value="2">Semester 2</option></select></label>
          {curricula.some(c=>c.curriculum)&&<label className="mt-4 block text-sm font-medium text-slate-700">Kurikulum<select name="curriculum" defaultValue={params.curriculum??""} className="form-select mt-2 w-full"><option value="">Semua kurikulum</option>{curricula.flatMap(c=>c.curriculum?[<option key={c.curriculum}>{c.curriculum}</option>]:[])}</select></label>}
          <div className="mt-5"><p className="text-sm font-medium text-slate-700">Tingkat kesulitan</p><div className="mt-3 space-y-2 text-sm text-slate-500">{difficulties.map(([value, label]) => <label className="flex items-center gap-2" key={value}><input className="form-check-input mt-0" type="checkbox" name="difficulty" value={value} defaultChecked={selectedDifficulty.includes(value)} />{label}</label>)}</div></div>
          <button className="btn btn-primary mt-6 w-full" type="submit">Terapkan Filter</button>
        </form>
      </aside>
      <section className="min-w-0">
        <form action="/bank-soal" className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          {params.level && <input type="hidden" name="level" value={params.level} />}
          {params.class && <input type="hidden" name="class" value={params.class} />}
          {params.subject && <input type="hidden" name="subject" value={params.subject} />}
          {params.topic && <input type="hidden" name="topic" value={params.topic} />}
          {params.curriculum && <input type="hidden" name="curriculum" value={params.curriculum} />}
          {params.semester && <input type="hidden" name="semester" value={params.semester} />}
          {selectedDifficulty.map((value) => <input key={value} type="hidden" name="difficulty" value={value} />)}
          <input name="q" defaultValue={params.q} aria-label="Cari paket soal" placeholder="Cari materi, mata pelajaran, atau paket soal..." className="form-control min-w-0 w-full" />
          <button className="btn btn-primary w-full sm:w-auto" type="submit">Cari Soal</button>
          <Link href="/favorit" className="btn btn-outline-secondary whitespace-nowrap"><i aria-hidden="true" className="fa-regular fa-heart mr-2" />Favorit Saya</Link>
        </form>
        <div className="mt-7 flex flex-wrap items-center gap-2"><strong className="mr-3 text-sm text-slate-700">{total} paket latihan ditemukan</strong>{active.map((label) => <span className="rounded-md bg-teal-50 px-3 py-1.5 text-xs text-teal-700" key={label}>{label}</span>)}</div>
        <div className="mt-6 grid min-w-0 gap-4 md:grid-cols-2">
          {quizzes.length ? quizzes.map((quiz) => {
            const difficulty = quiz.quizQuestions[0]?.question.difficulty ?? 2;
            return <article className="mi-course-card flex min-w-0 flex-col p-5" key={quiz.id}>
              <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal-100 text-lg text-teal-800"><i aria-hidden="true" className="fa-solid fa-book-open" /></span><span className="min-w-0 break-words text-xs font-semibold text-slate-600">{quiz.subject.name} · {quiz.subject.class?.name ?? quiz.subject.educationLevel.name}</span></div><span className={`shrink-0 rounded px-2 py-1 text-xs font-semibold ${difficultyStyle[difficulty]}`}>{difficultyLabel[difficulty]}</span></div>
              <h2 className="mt-5 text-lg font-bold text-slate-800">{quiz.title}</h2>
              <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">{quiz.description ?? "Latihan terarah untuk menguatkan konsep dan strategi."}</p>
              <p className="mt-5 text-sm text-slate-600">{quiz._count.quizQuestions} soal · {quiz.type==="TRYOUT"?`${quiz.durationMinutes} menit`:"Tanpa batas waktu"} · Gratis</p>
              <div className="mt-auto pt-5"><Link href={`/latihan/${quiz.slug}`} className="btn btn-outline-primary w-full">Mulai latihan <i className="fa-solid fa-arrow-right ml-2" aria-hidden="true"/></Link></div>
            </article>;
          }) : <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 md:col-span-2">Belum ada paket latihan yang cocok. Coba atur ulang filter.</div>}
        </div>
        <nav className="mt-8 flex items-center justify-center gap-2 text-sm" aria-label="Halaman bank soal">
          {page > 1 && <Link aria-label="Halaman sebelumnya" href={pageHref(page - 1)} className="btn btn-outline-secondary btn-sm">←</Link>}
          {Array.from({ length: totalPages }, (_, index) => index + 1).slice(0, 5).map((number) => <Link href={pageHref(number)} key={number} aria-current={number === page ? "page" : undefined} className={`btn btn-sm ${number === page ? "btn-primary" : "btn-outline-secondary"}`}>{number}</Link>)}
          {page < totalPages && <Link aria-label="Halaman selanjutnya" href={pageHref(page + 1)} className="btn btn-outline-secondary btn-sm">→</Link>}
        </nav>
      </section>
    </div>
  </div>;
}
