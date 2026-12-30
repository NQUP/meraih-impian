import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {redirect} from "next/navigation";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {PageNav} from "@/components/workspace-controls";
import {dateWib,pageNumber,cleanQuery} from "@/lib/guided-learning";
export default async function Tasks({searchParams}:{searchParams:Promise<{page?:string;q?:string;kelas?:string}>}){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const p=await searchParams,q=cleanQuery(p.q),page=pageNumber(p.page),groupId=z.string().uuid().safeParse(p.kelas).success?p.kelas:undefined,limit=20;
 const where={teacherId:user.id,...(groupId?{groupId}:{}),...(q?{title:{contains:q,mode:"insensitive" as const}}:{})};
 const [tasks,count,groups]=await Promise.all([prisma.learningTask.findMany({where,orderBy:{createdAt:"desc"},skip:(page-1)*limit,take:limit,select:{id:true,title:true,group:{select:{name:true}},dueAt:true,cancelledAt:true,_count:{select:{recipients:true}}}}),prisma.learningTask.count({where}),prisma.studyGroup.findMany({where:{teacherId:user.id},select:{id:true,name:true},orderBy:{name:"asc"}})]);
 return <div className="dashboard-page"><DashboardHeading title="Tugas siswa" description="Kelola penugasan dan pantau hasil kelas." actions={<Link className="btn btn-primary btn-sm" href={"/guru/tugas/baru"+(groupId?"?kelas="+groupId:"")}>+ Buat tugas</Link>}/>
 <section className="dashboard-panel"><FilterForm action="" className="grid gap-2 mb-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]"><input name="q" className="form-control" aria-label="Cari tugas" placeholder="Cari tugas" defaultValue={q}/><select name="kelas" className="form-select" aria-label="Filter kelas" defaultValue={groupId??""}><option value="">Semua kelas</option>{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select><SubmitButton className="btn btn-outline-primary" pendingText="Memuat hasil…">Filter</SubmitButton>{(q||groupId)&&<Link className="btn btn-outline-secondary" href="/guru/tugas">Reset</Link>}</FilterForm>
 <div className="dashboard-list">{tasks.map(t=><Link key={t.id} href={"/guru/tugas/"+t.id} className="dashboard-list-row"><div className="min-w-0"><strong className="break-words">{t.title}</strong><p className="mt-1 text-xs text-slate-500">{t.group.name} · {t._count.recipients} penerima · {dateWib(t.dueAt)}</p></div><span className="badge text-bg-light">{t.cancelledAt?"Dibatalkan":t.dueAt<=new Date()?"Ditutup":"Aktif"}</span></Link>)}</div>
 {!tasks.length&&<DashboardEmpty title="Belum ada tugas" description="Buat tugas atau ubah filter pencarian."/>}
 <PageNav page={page} total={count} limit={limit} href={n=>"/guru/tugas?"+new URLSearchParams({q,kelas:groupId??"",page:String(n)})}/></section></div>;
}
