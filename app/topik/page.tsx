import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {z} from "zod";
import {LearningDirectory} from "@/components/learning-directory";
import {prisma} from "@/lib/prisma";
import {cleanQuery,pageNumber} from "@/lib/guided-learning";
export default async function TopicsPage({searchParams}:{searchParams:Promise<{subject?:string;q?:string;page?:string}>}){
 const p=await searchParams,subject=z.string().uuid().safeParse(p.subject).success?p.subject:undefined,q=cleanQuery(p.q),page=pageNumber(p.page);
 const where={...(subject?{subjectId:subject}:{}),...(q?{name:{contains:q,mode:"insensitive" as const}}:{})};
 const [topics,total,selected]=await Promise.all([prisma.topic.findMany({where,include:{subject:{include:{educationLevel:true,class:true}},_count:{select:{questions:{where:{status:"PUBLISHED"}},quizzes:{where:{status:"PUBLISHED",generatedPractice:false}}}}},orderBy:[{name:"asc"},{id:"asc"}],take:24,skip:(page-1)*24}),prisma.topic.count({where}),subject?prisma.subject.findUnique({where:{id:subject},select:{classId:true,educationLevelId:true}}):null]);
 const base="/topik?"+new URLSearchParams({subject:subject??""});
 return <LearningDirectory title="Topik belajar" description="Pilih topik untuk melihat latihan yang sesuai." back={{href:"/mata-pelajaran?"+new URLSearchParams({class:selected?.classId??"",level:selected?.educationLevelId??""}),label:"Mata pelajaran"}} filters={<FilterForm action="" className="dashboard-panel workspace-filter mb-3"><input type="hidden" name="subject" value={subject??""}/><label><span className="form-label">Cari topik</span><input name="q" className="form-control" placeholder="Nama topik" defaultValue={q}/></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Cari</SubmitButton><Link href={base} className="btn btn-outline-secondary">Reset</Link></div></FilterForm>} total={total} page={page} href={n=>base+"&"+new URLSearchParams({q,page:String(n)})} items={topics.map(t=>({id:t.id,href:"/bank-soal?topic="+t.id,title:t.name,label:[t.subject.educationLevel.name,t.subject.class?.name,t.subject.name].filter(Boolean).join(" · "),detail:t._count.questions+" soal terbit · "+t._count.quizzes+" paket terbit"}))}/>;
}
