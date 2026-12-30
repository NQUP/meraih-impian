import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {z} from "zod";
import {LearningDirectory} from "@/components/learning-directory";
import {prisma} from "@/lib/prisma";
import {cleanQuery,pageNumber} from "@/lib/guided-learning";
export default async function SubjectsPage({searchParams}:{searchParams:Promise<{class?:string;level?:string;q?:string;page?:string}>}){
 const p=await searchParams,cls=z.string().uuid().safeParse(p.class).success?p.class:undefined,level=z.string().uuid().safeParse(p.level).success?p.level:undefined,q=cleanQuery(p.q),page=pageNumber(p.page);
 const where={...(cls?{classId:cls}:{}),...(level?{educationLevelId:level}:{}),...(q?{name:{contains:q,mode:"insensitive" as const}}:{})};
 const [subjects,total]=await Promise.all([prisma.subject.findMany({where,include:{educationLevel:true,class:true,_count:{select:{topics:true,quizzes:{where:{status:"PUBLISHED",generatedPractice:false}}}}},orderBy:[{name:"asc"},{id:"asc"}],take:24,skip:(page-1)*24}),prisma.subject.count({where})]);
 const base="/mata-pelajaran?"+new URLSearchParams({class:cls??"",level:level??""});
 return <LearningDirectory title="Mata pelajaran" description="Pilih mata pelajaran untuk melihat topik dan latihan." back={{href:"/kelas"+(level?"?level="+level:""),label:"Daftar kelas"}} filters={<FilterForm action="" className="dashboard-panel workspace-filter mb-3"><input type="hidden" name="class" value={cls??""}/><input type="hidden" name="level" value={level??""}/><label><span className="form-label">Cari mata pelajaran</span><input name="q" className="form-control" defaultValue={q} placeholder="Nama pelajaran"/></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Cari</SubmitButton><Link href={base} className="btn btn-outline-secondary">Reset</Link></div></FilterForm>} total={total} page={page} href={n=>base+"&"+new URLSearchParams({q,page:String(n)})} items={subjects.map(s=>({id:s.id,href:"/topik?subject="+s.id,title:s.name,label:s.educationLevel.name+(s.class?" · "+s.class.name:""),detail:s._count.topics+" topik · "+s._count.quizzes+" paket terbit"}))}/>;
}
