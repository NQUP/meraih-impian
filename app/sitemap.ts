import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const base=process.env.APP_URL;if(!base)return [];
 const quizzes=await prisma.quiz.findMany({where:{status:"PUBLISHED",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}}},select:{slug:true,updatedAt:true}});
 const materials=await prisma.learningMaterial.findMany({where:{status:"PUBLISHED"},select:{id:true,updatedAt:true}});
 return [...["/","/materi","/bank-soal","/tryout","/jenjang","/kelas","/mata-pelajaran","/tentang","/privasi","/ketentuan"].map(path=>({url:new URL(path,base).href})),...quizzes.map(q=>({url:new URL(`/latihan/${q.slug}`,base).href,lastModified:q.updatedAt})),...materials.map(m=>({url:new URL("/materi/"+m.id,base).href,lastModified:m.updatedAt}))];
}
