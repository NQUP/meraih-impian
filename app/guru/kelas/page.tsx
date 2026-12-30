import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {redirect} from "next/navigation";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {DashboardEmpty,DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {Feedback,PageNav} from "@/components/workspace-controls";
import {GroupForm} from "@/components/group-form";
import {pageNumber,cleanQuery} from "@/lib/guided-learning";
export default async function Groups({searchParams}:{searchParams:Promise<{q?:string;page?:string;error?:string;message?:string;baru?:string}>}){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const p=await searchParams;const page=pageNumber(p.page),q=cleanQuery(p.q),limit=20;
 const where={teacherId:user.id,...(q?{name:{contains:q,mode:"insensitive" as const}}:{})};
 const [groups,total,assignments]=await Promise.all([prisma.studyGroup.findMany({where,orderBy:{name:"asc"},skip:(page-1)*limit,take:limit,include:{_count:{select:{members:true,tasks:true}}}}),prisma.studyGroup.count({where}),p.baru==="1"?prisma.teacherAssignment.findMany({where:{teacherId:user.id,student:{role:"STUDENT",disabledAt:null}},select:{student:{select:{id:true,name:true,class:{select:{name:true}}}}},orderBy:{student:{name:"asc"}}}):[]]);
 return <div className="dashboard-page"><DashboardHeading title={p.baru==="1"?"Buat kelas bimbingan":"Kelas bimbingan"} description="Kelompokkan siswa yang ditugaskan admin dan berikan latihan." actions={p.baru!=="1"&&<><Link href="/guru/siswa" className="btn btn-outline-secondary btn-sm">Daftar siswa</Link><Link href="/guru/kelas?baru=1" className="btn btn-primary btn-sm">+ Kelas baru</Link></>}/><Feedback message={p.message} error={p.error}/>
 {p.baru==="1"&&<DashboardPanel title="Buat kelas" action={<Link href="/guru/kelas" className="btn btn-outline-secondary btn-sm">Batal</Link>}><GroupForm students={assignments.map(({student:s})=>({id:s.id,name:s.name,className:s.class?.name??"Kelas belum dipilih"}))}/></DashboardPanel>}
 {p.baru!=="1"&&<section className="dashboard-panel"><FilterForm action="" className="flex flex-wrap gap-2 mb-4"><input aria-label="Cari kelas" name="q" className="form-control flex-1 min-w-0" placeholder="Cari kelas" defaultValue={q}/><SubmitButton className="btn btn-outline-primary" pendingText="Memuat hasil…">Cari</SubmitButton>{q&&<Link className="btn btn-outline-secondary" href="/guru/kelas">Reset</Link>}</FilterForm>
 <div className="dashboard-list">{groups.map(g=><Link key={g.id} className="dashboard-list-row" href={"/guru/kelas/"+g.id}><div><strong>{g.name}</strong><p className="mt-1 text-xs text-slate-500">{g._count.members} siswa · {g._count.tasks} tugas</p></div><span className="text-teal-800">Kelola <i className="fa-solid fa-chevron-right ml-1" aria-hidden="true"/></span></Link>)}</div>
 {!groups.length&&<DashboardEmpty title={q?"Kelas tidak ditemukan":"Belum ada kelas"} action={<Link href={q?"/guru/kelas":"/guru/kelas?baru=1"} className="btn btn-primary btn-sm">{q?"Hapus filter":"Buat kelas pertama"}</Link>}/>}
 <PageNav page={page} total={total} limit={limit} href={n=>"/guru/kelas?"+new URLSearchParams({q,page:String(n)})}/></section>}</div>;
}
