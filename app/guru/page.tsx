import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MathText } from "@/components/math-text";

const statusLabels = {
  DRAFT: { label: "Draf", style: "bg-slate-100 text-slate-600" },
  REVIEW: { label: "Menunggu review", style: "bg-amber-50 text-amber-800" },
  PUBLISHED: { label: "Terbit", style: "bg-emerald-50 text-emerald-700" },
} as const;

export default async function TeacherDashboard({searchParams}:{searchParams:Promise<{message?:string;error?:string;edit?:string}>}){
  const teacher=await requireUser();
  if(teacher.role==="ADMIN") redirect("/admin");
  if(teacher.role!=="TEACHER") redirect("/dashboard");

  // Preserve direct links from the previous combined teacher/editor page.
  const params=await searchParams;
  if(params.edit||params.message||params.error){
    const query=new URLSearchParams();
    if(params.edit)query.set("edit",params.edit);
    if(params.message)query.set("message",params.message);
    if(params.error)query.set("error",params.error);
    redirect("/guru/soal?"+query.toString());
  }

  const author={createdById:teacher.id};
  const assigned={teacherId:teacher.id,student:{role:"STUDENT" as const,disabledAt:null}};
  const [questionCount,reviewCount,publishedCount,packageCount,studentCount,recentQuestions,students]=await Promise.all([
    prisma.question.count({where:author}),
    prisma.question.count({where:{...author,status:"REVIEW"}}),
    prisma.question.count({where:{...author,status:"PUBLISHED"}}),
    prisma.quiz.count({where:author}),
    prisma.teacherAssignment.count({where:assigned}),
    prisma.question.findMany({where:author,select:{id:true,code:true,content:true,status:true,subject:{select:{name:true}},updatedAt:true},orderBy:{updatedAt:"desc"},take:5}),
    prisma.teacherAssignment.findMany({where:assigned,select:{student:{select:{id:true,name:true,class:{select:{name:true}}}}},orderBy:{createdAt:"desc"},take:5}),
  ]);
  const results=students.length?await prisma.quizAttempt.groupBy({
    by:["userId"],where:{userId:{in:students.map(a=>a.student.id)},status:"COMPLETED",OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:new Date()}}}]},
    _count:{_all:true},_avg:{score:true},
  }):[];
  const stats=[
    {label:"Total soal",value:questionCount,detail:`${publishedCount} soal terbit`,icon:"fa-book-open",color:"bg-blue-50 text-blue-700",href:"/guru/soal"},
    {label:"Menunggu review",value:reviewCount,detail:"Diajukan ke admin",icon:"fa-clock",color:"bg-amber-50 text-amber-700",href:"/guru/soal"},
    {label:"Paket latihan",value:packageCount,detail:"Paket yang kamu susun",icon:"fa-layer-group",color:"bg-violet-50 text-violet-700",href:"/guru/paket"},
    {label:"Siswa bimbingan",value:studentCount,detail:"Ditugaskan oleh admin",icon:"fa-users",color:"bg-emerald-50 text-emerald-700",href:"/guru/siswa"},
  ];

  return <div className="mx-auto max-w-7xl px-5 py-8 sm:px-7 lg:px-9">
    <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="mb-2 text-sm font-semibold text-indigo-700">Ruang guru / Dashboard</p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Selamat datang, {teacher.name.split(" ")[0]}!</h1>
        <p className="mt-2 text-sm text-slate-500">Kelola soal, paket latihan, dan perkembangan siswa bimbingan.</p>
      </div>
      <Link href="/guru/soal" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"><i className="fa-solid fa-plus" aria-hidden="true"/> Buat soal</Link>
    </header>

    <section aria-label="Ringkasan aktivitas guru" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map(s=><Link className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md" href={s.href} key={s.label}>
        <div className="flex items-center justify-between gap-3"><span className={`grid size-11 place-items-center rounded-xl ${s.color}`}><i aria-hidden="true" className={`fa-solid ${s.icon}`}/></span><i aria-hidden="true" className="fa-solid fa-arrow-up-right-from-square text-xs text-slate-300 group-hover:text-indigo-600"/></div>
        <p className="mt-4 text-sm font-semibold text-slate-600">{s.label}</p>
        <strong className="mt-2 block text-3xl font-bold text-slate-900">{s.value.toLocaleString("id-ID")}</strong>
        <p className="mt-2 text-xs text-slate-500">{s.detail}</p>
      </Link>)}
    </section>

    <section className="mt-6 overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-700 to-blue-600 px-6 py-6 text-white shadow-sm sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="max-w-xl"><h2 className="text-xl font-bold">Buat materi belajar berikutnya</h2><p className="mt-2 text-sm leading-relaxed text-indigo-100">Soal baru ditinjau admin sebelum diterbitkan. Soal yang telah terbit dapat dimasukkan ke paket latihan.</p></div>
        <div className="flex flex-wrap gap-3"><Link href="/guru/soal" className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 hover:bg-indigo-50">Kelola soal</Link><Link href="/guru/paket" className="rounded-xl border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">Susun paket</Link></div>
      </div>
    </section>

    <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">Soal terbaru</h2><Link href="/guru/soal" className="text-sm font-semibold text-indigo-700">Lihat semua →</Link></div>
        {recentQuestions.length?<div className="mt-3 divide-y divide-slate-100">{recentQuestions.map(q=><article key={q.id} className="py-4">
          <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-slate-500">{q.code} · {q.subject.name}</span><span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${statusLabels[q.status].style}`}>{statusLabels[q.status].label}</span></div>
          <p className="mt-2 line-clamp-2 break-words text-sm text-slate-700"><MathText text={q.content}/></p>
          {q.status!=="PUBLISHED"&&<Link className="mt-2 inline-block text-xs font-semibold text-indigo-700" href={`/guru/soal?edit=${q.id}`}>Edit soal →</Link>}
        </article>)}</div>:<div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center"><span className="mb-3 grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><i aria-hidden="true" className="fa-solid fa-book-open"/></span><p className="font-semibold text-slate-800">Belum ada soal</p><p className="mb-4 mt-1 text-sm text-slate-500">Mulai dengan menambahkan soal pertamamu.</p><Link href="/guru/soal" className="text-sm font-bold text-indigo-700">Buat soal pertama →</Link></div>}
      </section>

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">Siswa bimbingan</h2><Link href="/guru/siswa" className="text-sm font-semibold text-indigo-700">Lihat semua →</Link></div>
        {students.length?<div className="mt-3 divide-y divide-slate-100">{students.map(({student:s})=>{
          const result=results.find(r=>r.userId===s.id);
          return <article key={s.id} className="flex items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="truncate font-semibold text-slate-800">{s.name}</p><p className="mt-1 text-xs text-slate-500">{s.class?.name??"Belum ada kelas"} · {result?._count._all??0} latihan</p></div><div className="shrink-0 text-right"><strong className="text-lg text-indigo-700">{result?._avg.score!=null?Math.round(result._avg.score):"—"}</strong><p className="text-[10px] text-slate-500">Rata-rata</p></div></article>
        })}</div>:<div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center"><span className="mb-3 grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><i aria-hidden="true" className="fa-solid fa-users"/></span><p className="font-semibold text-slate-800">Belum ada siswa</p><p className="mt-1 text-sm text-slate-500">Admin akan menugaskan siswa bimbingan kepadamu.</p></div>}
      </section>
    </div>
  </div>;
}
