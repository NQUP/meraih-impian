import {MutationForm} from "@/components/mutation-form";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { MathText } from "@/components/math-text";
import { getSession } from "@/lib/auth";
import { toggleMaterialProgress } from "@/app/materi-actions";
import { SubmitButton } from "@/components/submit-button";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
  const {id}=await params;
  const m=z.string().uuid().safeParse(id).success?await prisma.learningMaterial.findFirst({where:{id,status:"PUBLISHED"},select:{title:true,summary:true}}):null;
  return m?{title:m.title,description:m.summary,alternates:{canonical:"/materi/"+id}}:{title:"Materi tidak ditemukan",robots:{index:false}};
}

export default async function MaterialDetail({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  if(!z.string().uuid().safeParse(id).success)notFound();
  const material=await prisma.learningMaterial.findFirst({where:{id,status:"PUBLISHED"},include:{topic:{include:{subject:{include:{educationLevel:true,class:true}}}}}});
  if(!material)notFound();
  const {topic}=material;
  const user=await getSession();
  const completed=user?.role==="STUDENT"&&!!await prisma.materialProgress.findUnique({where:{userId_materialId:{userId:user.id,materialId:id}}});
  const quizzes=await prisma.quiz.findMany({where:{topicId:topic.id,status:"PUBLISHED",type:"PRACTICE",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}}},select:{id:true,slug:true,title:true,_count:{select:{quizQuestions:true}}},take:6,orderBy:{createdAt:"desc"}});
  return <div className="site-container py-8 lg:py-12"><Link href="/materi" className="text-sm font-semibold text-teal-800">← Semua materi</Link><div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(240px,1fr)]">
    <article className="mi-workspace-card min-w-0 p-6 sm:p-9"><div className="flex flex-wrap gap-2 text-sm font-semibold text-teal-800"><span>{topic.subject.educationLevel.name}</span><span>· {topic.subject.class?.name??"Umum"}</span><span>· {topic.subject.name}</span></div><h1 className="mt-3 text-3xl font-bold leading-tight text-slate-900">{material.title}</h1><p className="mt-4 text-slate-600 leading-7">{material.summary}</p><hr className="my-6 text-slate-200"/><h2 className="text-xl font-bold">Penjelasan</h2><div className="mt-4 whitespace-pre-wrap break-words text-base leading-8 text-slate-800"><MathText text={material.content}/></div><section className="mt-7 rounded-xl border border-teal-100 bg-teal-50 p-5"><h2 className="text-lg font-bold text-teal-900">Contoh dan pembahasan</h2><div className="mt-3 whitespace-pre-wrap break-words leading-7"><MathText text={material.example}/></div></section></article>
    <aside className="space-y-4">{user?.role==="STUDENT"&&<section className="mi-workspace-card p-5"><h2 className="font-bold">Progres materi</h2><p className="mt-2 text-sm text-slate-600">{completed?"Sudah dipelajari":"Tandai setelah membaca materi."}</p><MutationForm action={toggleMaterialProgress} className="mt-3"><input type="hidden" name="id" value={id}/><input type="hidden" name="complete" value={completed?"0":"1"}/><SubmitButton className={completed?"btn btn-outline-secondary w-full":"btn btn-primary w-full"}>{completed?"Batalkan tanda selesai":"Tandai sudah dipelajari"}</SubmitButton></MutationForm></section>}<section className="mi-workspace-card p-5"><h2 className="font-bold">Latihan materi ini</h2>{quizzes.length?quizzes.map(q=><Link className="mt-3 block rounded-lg border p-3 hover:border-teal-500" key={q.id} href={"/latihan/"+q.slug}><strong className="block text-sm">{q.title}</strong><span className="mt-1 text-xs text-slate-600">{q._count.quizQuestions} soal · Gratis</span></Link>):<p className="mt-3 text-sm text-slate-600">Latihan khusus topik ini belum tersedia.</p>}<Link href={"/bank-soal?subject="+topic.subjectId} className="btn btn-primary mt-4 w-full">Latihan mata pelajaran</Link></section><Link href={"/materi?class="+(topic.subject.classId??"")+"&level="+topic.subject.educationLevelId} className="btn btn-outline-primary w-full">Materi lain sesuai jenjang</Link></aside>
  </div></div>;
}
