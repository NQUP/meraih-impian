import type { Metadata } from "next";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {title:"Materi pembelajaran gratis",description:"Ringkasan materi dan contoh soal gratis untuk SD, SMP, SMA, dan SMK."};

export default async function Materials({searchParams}:{searchParams:Promise<{q?:string;level?:string;class?:string;page?:string}>}){
  const params = await searchParams;
  const session=await getSession();
  const q = typeof params.q === "string" ? params.q.trim().slice(0,100) : "";
  const level = z.string().uuid().safeParse(params.level).success ? params.level : undefined;
  const classId = z.string().uuid().safeParse(params.class).success ? params.class : undefined;
  const raw = Number(params.page ?? 1);
  const page = Number.isSafeInteger(raw) && raw>0 ? Math.min(raw,1000) : 1;
  const limit=12;
  const where: Prisma.LearningMaterialWhereInput = {
    status:"PUBLISHED",
    topic:{subject:{...(level?{educationLevelId:level}:{}),...(classId?{classId}:{} )}},
    ...(q?{OR:[{title:{contains:q,mode:"insensitive"}},{summary:{contains:q,mode:"insensitive"}},{topic:{name:{contains:q,mode:"insensitive"}}},{topic:{subject:{name:{contains:q,mode:"insensitive"}}}}]}:{})
  };
  const [materials,total,levels,classes] = await Promise.all([
    prisma.learningMaterial.findMany({where,include:{topic:{include:{subject:{include:{educationLevel:true,class:true}}}}},orderBy:{updatedAt:"desc"},skip:(page-1)*limit,take:limit}),
    prisma.learningMaterial.count({where}),
    prisma.educationLevel.findMany({orderBy:{sortOrder:"asc"}}),
    prisma.class.findMany({include:{educationLevel:true},orderBy:[{educationLevel:{sortOrder:"asc"}},{sortOrder:"asc"}]}),
  ]);
  const read=session?.role==="STUDENT"?await prisma.materialProgress.findMany({where:{userId:session.id,materialId:{in:materials.map(m=>m.id)}},select:{materialId:true}}):[];
  const readIds=new Set(read.map(m=>m.materialId));
  const href=(n:number)=>"/materi?"+new URLSearchParams({q,level:level??"",class:classId??"",page:String(n)});
  return <div className="site-container py-9 lg:py-12">
    <div className="mi-workspace-banner rounded-2xl p-6 sm:p-9"><p className="mb-2 text-sm font-semibold text-teal-100">Belajar gratis</p><h1 className="text-3xl font-bold text-white sm:text-4xl">Materi pembelajaran</h1><p className="mt-3 max-w-2xl text-teal-50">Pahami konsep, pelajari contoh soal, lalu lanjutkan dengan latihan sesuai jenjangmu.</p></div>
    <form className="mi-workspace-card mt-6 grid gap-3 p-4 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
      <label><span className="form-label">Cari materi</span><input className="form-control" name="q" defaultValue={q} placeholder="Contoh: pecahan, statistika"/></label>
      <label><span className="form-label">Jenjang</span><select className="form-select" name="level" defaultValue={level??""}><option value="">Semua jenjang</option>{levels.map(l=><option value={l.id} key={l.id}>{l.name}</option>)}</select></label>
      <label><span className="form-label">Kelas</span><select className="form-select" name="class" defaultValue={classId??""}><option value="">Semua kelas</option>{classes.filter(c=>!level||level===c.educationLevelId).map(c=><option key={c.id} value={c.id}>{c.educationLevel.name} · {c.name}</option>)}</select></label>
      <button className="btn btn-primary">Cari materi</button>
    </form>
    <p className="my-5 text-sm text-slate-600">{total} materi tersedia</p>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {materials.map(m=><article className="mi-course-card flex flex-col" key={m.id}><div className="mi-course-cover flex items-center justify-between" data-level={m.topic.subject.educationLevel.name}><div><p className="text-xs font-medium">{m.topic.subject.educationLevel.name} · {m.topic.subject.class?.name??"Umum"}</p><p className="mt-1 font-bold">{m.topic.subject.name}</p></div><i className="fa-solid fa-book-open text-3xl opacity-60" aria-hidden="true"/></div><div className="flex flex-1 flex-col p-5">{readIds.has(m.id)&&<p className="text-xs text-emerald-700 font-semibold mb-1">✓ Sudah dipelajari</p>}<h2 className="text-lg font-bold">{m.title}</h2><p className="my-3 line-clamp-3 text-sm leading-6 text-slate-600">{m.summary}</p><Link className="btn btn-outline-primary mt-auto" href={"/materi/"+m.id}>Pelajari materi</Link></div></article>)}
      {!materials.length&&<p className="empty col-span-full">Belum ada materi yang cocok. <Link className="text-teal-800" href="/materi">Lihat semua materi</Link> atau <Link className="text-teal-800" href="/bank-soal">buka bank soal</Link>.</p>}
    </div>
    <nav className="mt-6 flex justify-between">{page>1&&<Link href={href(page-1)} className="btn btn-outline-secondary">Sebelumnya</Link>}{page*limit<total&&<Link href={href(page+1)} className="btn btn-outline-secondary">Berikutnya</Link>}</nav>
  </div>;
}
