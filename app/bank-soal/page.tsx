import Link from "next/link";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {CatalogFilters} from "@/components/catalog-filters";
import {PageNav} from "@/components/workspace-controls";


const difficultyLabel: Record<number, string> = { 1: "Mudah", 2: "Sedang", 3: "Sulit" };
const difficultyStyle: Record<number, string> = { 1: "bg-emerald-50 text-emerald-600", 2: "bg-teal-50 text-teal-700", 3: "bg-rose-50 text-rose-600" };


export default async function QuestionBankPage({ searchParams }: { searchParams: Promise<{ q?: string; level?: string; class?: string; subject?: string; topic?: string; semester?: string; curriculum?:string; difficulty?: string | string[]; page?: string }> }) {
  const raw = await searchParams;
  const uuid = (value:unknown) => z.string().uuid().safeParse(value).success ? String(value) : undefined;
  const params = { ...raw, q: typeof raw.q === "string" ? raw.q.trim().slice(0,100) : undefined,
    curriculum:typeof raw.curriculum==="string"?raw.curriculum.trim().slice(0,80):undefined,level: uuid(raw.level), class: uuid(raw.class), subject: uuid(raw.subject), topic: uuid(raw.topic) };
  const rawPage=Number(params.page??1);
  const requested=Number.isSafeInteger(rawPage)&&rawPage>0?Math.min(rawPage,10000):1;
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
  const total=await prisma.quiz.count({where}),page=Math.min(requested,Math.max(1,Math.ceil(total/limit)));
  const [levels, classes, subjects, topics, quizzes, curricula] = await Promise.all([
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.class.findMany({ orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }], include: { educationLevel: true } }),
    prisma.subject.findMany({ orderBy: { name: "asc" }, include:{educationLevel:true,class:true} }),
    prisma.topic.findMany({ select: { id: true, name: true, subjectId:true, subject:{select:{name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}}} }, orderBy:{name:"asc"},take:1000 }),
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
    prisma.quiz.findMany({where:{status:"PUBLISHED",type:"PRACTICE",curriculum:{not:null}},select:{curriculum:true},distinct:["curriculum"],orderBy:{curriculum:"asc"}}),
  ]);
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

  return <div className="dashboard-page">
    <DashboardHeading title="Bank soal" description="Temukan paket latihan sesuai jenjang dan mata pelajaran." actions={<><Link href="/favorit" className="btn btn-outline-secondary btn-sm"><i className="fa-regular fa-heart mr-2" aria-hidden="true"/>Favorit</Link><Link href="/latihan/acak" className="btn btn-primary btn-sm"><i className="fa-solid fa-shuffle mr-2" aria-hidden="true"/>Latihan acak</Link></>}/>
    <CatalogFilters key={pageHref(1)} path="/bank-soal" bank initial={params} levels={levels.map(l=>({id:l.id,name:l.name}))} classes={classes.map(c=>({id:c.id,name:c.name,levelId:c.educationLevelId,label:c.educationLevel.name+" · "+c.name}))} subjects={subjects.map(s=>({id:s.id,name:s.name,levelId:s.educationLevelId,classId:s.classId,label:s.educationLevel.name+" · "+(s.class?.name??"Umum")+" · "+s.name}))} topics={topics.map(t=>({id:t.id,name:t.name,subjectId:t.subjectId,label:t.subject.educationLevel.name+" · "+(t.subject.class?.name??"Umum")+" · "+t.name}))} curricula={curricula.flatMap(c=>c.curriculum?[c.curriculum]:[])} difficulty={selectedDifficulty}/>
    <div className="mt-5 flex flex-wrap items-center gap-2"><strong className="text-sm text-slate-600">{total} paket latihan ditemukan</strong>{active.map((label,i)=><span className="badge text-bg-light" key={label+i}>{label}</span>)}</div>
        <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quizzes.length ? quizzes.map((quiz) => {
            const difficulty = quiz.quizQuestions[0]?.question.difficulty ?? 2;
            return <article className="mi-course-card flex min-w-0 flex-col p-5" key={quiz.id}>
              <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal-100 text-lg text-teal-800"><i aria-hidden="true" className="fa-solid fa-book-open" /></span><span className="min-w-0 break-words text-xs font-semibold text-slate-600">{quiz.subject.name} · {quiz.subject.class?.name ?? quiz.subject.educationLevel.name}</span></div><span className={`shrink-0 rounded px-2 py-1 text-xs font-semibold ${difficultyStyle[difficulty]}`}>{difficultyLabel[difficulty]}</span></div>
              <h2 className="mt-5 text-lg font-bold text-slate-800">{quiz.title}</h2>
              <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">{quiz.description ?? "Latihan terarah untuk menguatkan konsep dan strategi."}</p>
              <p className="mt-5 text-sm text-slate-600">{quiz._count.quizQuestions} soal · {quiz.type==="TRYOUT"?`${quiz.durationMinutes} menit`:"Tanpa batas waktu"} · Gratis</p>
              <div className="mt-auto pt-5"><Link href={`/latihan/${quiz.slug}`} className="btn btn-outline-primary w-full">Mulai latihan <i className="fa-solid fa-arrow-right ml-2" aria-hidden="true"/></Link></div>
            </article>;
          }) : <div className="dashboard-panel col-span-full"><DashboardEmpty title="Belum ada paket latihan yang cocok" action={<Link href="/bank-soal" className="btn btn-outline-primary btn-sm">Hapus filter</Link>}/></div>}
        </div>
        <PageNav page={page} total={total} limit={limit} href={pageHref}/>
  </div>;
}
