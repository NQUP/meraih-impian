import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {z} from "zod";
import {LearningDirectory} from "@/components/learning-directory";
import {prisma} from "@/lib/prisma";
export default async function ClassesPage({searchParams}:{searchParams:Promise<{level?:string}>}){
 const p=await searchParams,level=z.string().uuid().safeParse(p.level).success?p.level:undefined;
 const [levels,classes]=await Promise.all([prisma.educationLevel.findMany({orderBy:{sortOrder:"asc"}}),prisma.class.findMany({where:level?{educationLevelId:level}:undefined,include:{educationLevel:true,_count:{select:{subjects:true}}},orderBy:[{educationLevel:{sortOrder:"asc"}},{sortOrder:"asc"}]})]);
 return <LearningDirectory title="Pilih kelas" description="Temukan mata pelajaran sesuai kelas." back={{href:"/jenjang",label:"Jenjang pendidikan"}} filters={<FilterForm action="" className="dashboard-panel workspace-filter mb-3"><label><span className="form-label">Jenjang</span><select className="form-select" name="level" defaultValue={level??""}><option value="">Semua jenjang</option>{levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Terapkan</SubmitButton><Link href="/kelas" className="btn btn-outline-secondary">Reset</Link></div></FilterForm>} items={classes.map(c=>({id:c.id,href:"/mata-pelajaran?class="+c.id,title:c.name,label:c.educationLevel.name,detail:c._count.subjects+" mata pelajaran"}))}/>;
}
