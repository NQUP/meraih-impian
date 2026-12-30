import type { Metadata } from "next";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {CatalogFilters} from "@/components/catalog-filters";
import {PageNav} from "@/components/workspace-controls";

export const metadata: Metadata = {title:"Materi pembelajaran gratis",description:"Ringkasan materi dan contoh soal gratis untuk SD, SMP, SMA, dan SMK."};

export default async function Materials({searchParams}:{searchParams:Promise<{q?:string;level?:string;class?:string;page?:string}>}){
  const params = await searchParams;
  const session=await getSession();
  const q = typeof params.q === "string" ? params.q.trim().slice(0,100) : "";
  const level = z.string().uuid().safeParse(params.level).success ? params.level : undefined;
  const classId = z.string().uuid().safeParse(params.class).success ? params.class : undefined;
  const raw = Number(params.page ?? 1);
  const requested = Number.isSafeInteger(raw) && raw>0 ? Math.min(raw,1000) : 1;
  const limit=12;
  const where: Prisma.LearningMaterialWhereInput = {
    status:"PUBLISHED",
    topic:{subject:{...(level?{educationLevelId:level}:{}),...(classId?{classId}:{} )}},
    ...(q?{OR:[{title:{contains:q,mode:"insensitive"}},{summary:{contains:q,mode:"insensitive"}},{topic:{name:{contains:q,mode:"insensitive"}}},{topic:{subject:{name:{contains:q,mode:"insensitive"}}}}]}:{})
  };
  const total=await prisma.learningMaterial.count({where}),page=Math.min(requested,Math.max(1,Math.ceil(total/limit)));
  const [materials,levels,classes] = await Promise.all([
    prisma.learningMaterial.findMany({where,include:{topic:{include:{subject:{include:{educationLevel:true,class:true}}}}},orderBy:{updatedAt:"desc"},skip:(page-1)*limit,take:limit}),
    prisma.educationLevel.findMany({orderBy:{sortOrder:"asc"}}),
    prisma.class.findMany({include:{educationLevel:true},orderBy:[{educationLevel:{sortOrder:"asc"}},{sortOrder:"asc"}]}),
  ]);
  const read=session?.role==="STUDENT"?await prisma.materialProgress.findMany({where:{userId:session.id,materialId:{in:materials.map(m=>m.id)}},select:{materialId:true}}):[];
  const readIds=new Set(read.map(m=>m.materialId));
  const href=(n:number)=>"/materi?"+new URLSearchParams({q,level:level??"",class:classId??"",page:String(n)});
  return <div className="dashboard-page"><DashboardHeading title="Materi pembelajaran" description="Pelajari konsep dan contoh soal, lalu lanjutkan latihan."/>
    <CatalogFilters key={href(1)} path="/materi" initial={{q,level,class:classId}} levels={levels.map(l=>({id:l.id,name:l.name}))} classes={classes.map(c=>({id:c.id,name:c.name,levelId:c.educationLevelId,label:c.educationLevel.name+" · "+c.name}))}/>
    <p className="my-4 text-sm text-slate-600">{total} materi tersedia</p>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {materials.map(m=><article className="mi-course-card flex flex-col" key={m.id}><div className="mi-course-cover flex items-center justify-between" data-level={m.topic.subject.educationLevel.name}><div><p className="text-xs font-medium">{m.topic.subject.educationLevel.name} · {m.topic.subject.class?.name??"Umum"}</p><p className="mt-1 font-bold">{m.topic.subject.name}</p></div><i className="fa-solid fa-book-open text-3xl opacity-60" aria-hidden="true"/></div><div className="flex flex-1 flex-col p-5">{readIds.has(m.id)&&<p className="text-xs text-emerald-700 font-semibold mb-1">✓ Sudah dipelajari</p>}<h2 className="text-lg font-bold">{m.title}</h2><p className="my-3 line-clamp-3 text-sm leading-6 text-slate-600">{m.summary}</p><Link className="btn btn-outline-primary mt-auto" href={"/materi/"+m.id}>Pelajari materi</Link></div></article>)}
      {!materials.length&&<div className="dashboard-panel col-span-full"><DashboardEmpty title="Belum ada materi yang cocok" action={<Link className="btn btn-outline-primary btn-sm" href="/materi">Hapus filter</Link>}/></div>}
    </div>
    <PageNav page={page} total={total} limit={limit} href={href}/>
  </div>;
}
