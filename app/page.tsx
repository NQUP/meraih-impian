import Link from "next/link";
import { prisma } from "@/lib/prisma";
const levelStyle:Record<string,{icon:string;bg:string;description:string}>={
 SD:{icon:"fa-shapes",bg:"bg-emerald-100 text-emerald-700",description:"Fondasi belajar yang menyenangkan"},
 SMP:{icon:"fa-compass-drafting",bg:"bg-sky-100 text-sky-700",description:"Perkuat konsep dan pemahaman"},
 SMA:{icon:"fa-atom",bg:"bg-violet-100 text-violet-700",description:"Persiapan akademik dan ujian"},
 SMK:{icon:"fa-laptop-code",bg:"bg-amber-100 text-amber-700",description:"Asah pengetahuan dan keterampilan"},
};
export default async function HomePage(){
 const [levels,subjects,quizCount,questionCount,studentCount,tryoutCount,latest,settings]=await Promise.all([
 prisma.educationLevel.findMany({orderBy:{sortOrder:"asc"},include:{_count:{select:{classes:true}}}}),
 prisma.subject.findMany({orderBy:{name:"asc"},take:8,include:{educationLevel:true,_count:{select:{questions:{where:{status:"PUBLISHED"}}}}}}),
 prisma.quiz.count({where:{status:"PUBLISHED",type:"PRACTICE"}}),
 prisma.question.count({where:{status:"PUBLISHED"}}),prisma.user.count({where:{role:"STUDENT"}}),
 prisma.quiz.count({where:{status:"PUBLISHED",type:"TRYOUT"}}),
 prisma.quiz.findMany({where:{status:"PUBLISHED",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}}},include:{subject:{include:{educationLevel:true}},_count:{select:{quizQuestions:true}}},orderBy:{createdAt:"desc"},take:3}),prisma.siteSetting.findUnique({where:{id:"main"}})
 ]);
 return <>
  {settings?.announcement && <div className="alert alert-info mb-0 rounded-none border-0 text-center" role="status">{settings.announcement}</div>}
  <section className="mi-home-hero">
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 md:py-16 lg:grid-cols-[1.1fr_.9fr]">
      <div>
        <p className="mb-3 text-sm font-semibold text-blue-700">Bank soal & tryout</p>
        <h1 className="max-w-xl text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">Persiapan ujian dimulai dari latihan yang tepat.</h1>
        <p className="mt-5 max-w-lg text-base leading-7 text-slate-600">Temukan latihan soal SD, SMP, SMA, dan SMK. Kerjakan soal, pelajari pembahasan, dan pantau hasil belajarmu.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/bank-soal" className="btn btn-primary">Lihat bank soal <i className="fa-solid fa-arrow-right ms-2" aria-hidden="true"/></Link>
          <Link href="/tryout" className="btn btn-outline-secondary">Lihat tryout</Link>
        </div>
        <dl className="mt-8 flex flex-wrap gap-8 border-t border-slate-200 pt-5">
          <div><dt className="text-sm text-slate-500">Soal tersedia</dt><dd className="mt-1 text-2xl font-bold text-slate-900">{questionCount.toLocaleString("id-ID")}</dd></div>
          <div><dt className="text-sm text-slate-500">Paket latihan</dt><dd className="mt-1 text-2xl font-bold text-slate-900">{quizCount.toLocaleString("id-ID")}</dd></div>
          <div><dt className="text-sm text-slate-500">Tryout</dt><dd className="mt-1 text-2xl font-bold text-slate-900">{tryoutCount.toLocaleString("id-ID")}</dd></div>
        </dl>
      </div>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-700"><i className="fa-solid fa-book-open mr-2 text-blue-700" aria-hidden="true"/>Contoh latihan</h2>
          <span className="badge text-bg-light">Matematika · SD</span>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-sm text-slate-500">Soal 1</p>
          <h3 className="mt-2 text-xl font-semibold text-slate-900">Berapakah hasil 24 ÷ 6?</h3>
          <ul className="mt-4 grid gap-2">
            {["3","4","5","6"].map((v,i)=><li key={v} className={`flex items-center gap-3 rounded border px-3 py-2.5 text-sm ${v==="4"?"border-green-600 bg-green-50 text-green-800":"border-slate-200 text-slate-700"}`}><span className="w-5 text-sm font-semibold">{String.fromCharCode(65+i)}.</span>{v}{v==="4"&&<i className="fa-solid fa-check ml-auto" aria-label="Jawaban benar"/>}</li>)}
          </ul>
          <div className="alert alert-success mt-4 mb-0 text-sm" role="note"><strong>Jawaban benar.</strong> 6 × 4 = 24.</div>
        </div>
      </div>
    </div>
  </section>
  <section className="mx-auto max-w-6xl px-5 py-10">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-2xl font-bold">Pilih jenjang pendidikan</h2><p className="mt-1 text-sm text-slate-600">Cari latihan sesuai kelas dan materi sekolah.</p></div>
      <Link className="btn btn-outline-secondary btn-sm" href="/jenjang">Semua jenjang</Link>
    </div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{levels.map(l=>{
      const style=levelStyle[l.name]??{icon:"fa-book",bg:"bg-blue-50 text-blue-700",description:"Temukan materi yang sesuai"};
      return <Link href={`/kelas?level=${l.id}`} key={l.id} className="mi-feature-card">
        <div className="flex items-center gap-3"><span className={`grid size-10 shrink-0 place-items-center rounded ${style.bg}`}><i className={`fa-solid ${style.icon}`} aria-hidden="true"/></span><div><h3 className="text-lg font-semibold">{l.name}</h3><p className="text-sm text-slate-500">{l._count.classes} kelas</p></div><i className="fa-solid fa-chevron-right ml-auto text-xs text-slate-400" aria-hidden="true"/></div>
      </Link>
    })}</div>
    {!levels.length&&<p className="empty mt-4">Jenjang pendidikan belum tersedia.</p>}
  </section>
  <section className="border-y border-slate-200 bg-white">
    <div className="mx-auto max-w-6xl px-5 py-10"><h2 className="text-2xl font-bold">Mata pelajaran</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{subjects.map(s=><Link href={`/bank-soal?subject=${s.id}`} key={s.id} className="mi-feature-card"><h3 className="font-semibold">{s.name}</h3><p className="mt-1 text-sm text-slate-500">{s.educationLevel.name} · {s._count.questions} soal</p></Link>)}</div>{!subjects.length&&<p className="empty mt-4">Mata pelajaran belum tersedia.</p>}</div>
  </section>
  <section className="mx-auto max-w-6xl px-5 py-10">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">Paket terbaru</h2><Link href="/bank-soal" className="btn btn-outline-secondary btn-sm">Semua paket</Link></div>
    <div className="mt-5 grid gap-3 md:grid-cols-3">{latest.map(q=><Link href={`/latihan/${q.slug}`} key={q.id} className="mi-feature-card"><span className="badge text-bg-primary">{q.type==="TRYOUT"?"Tryout":"Latihan"}</span><span className="ml-2 text-xs text-slate-500">{q.subject.educationLevel.name}</span><h3 className="mt-3 text-lg font-semibold">{q.title}</h3><p className="mt-2 line-clamp-2 text-sm text-slate-500">{q.description??q.subject.name}</p><p className="mt-4 border-t border-slate-200 pt-3 text-sm text-slate-600">{q._count.quizQuestions} soal · {q.type==="TRYOUT"?`${q.durationMinutes} menit`:"Tanpa timer"}</p></Link>)}</div>
    {!latest.length&&<p className="empty mt-4">Paket belajar sedang disiapkan.</p>}
  </section>
  <section className="mx-auto max-w-6xl px-5 pb-10">
    <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
      <div><h2 className="text-lg font-semibold">Simpan hasil latihanmu</h2><p className="mt-1 text-sm text-slate-500">{studentCount? `${studentCount.toLocaleString("id-ID")} akun siswa telah terdaftar.`:"Daftar untuk menyimpan riwayat dan target belajar."}</p></div>
      <Link href="/registrasi" className="btn btn-primary shrink-0">Daftar gratis</Link>
    </div>
  </section>
 </>;
}
