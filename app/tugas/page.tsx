import Link from "next/link";
import {redirect} from "next/navigation";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {finalizeExpiredAttempts} from "@/lib/attempts";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {PageNav} from "@/components/workspace-controls";
import {pageNumber,taskState,taskLabels,dateWib} from "@/lib/guided-learning";
export default async function StudentTasks({searchParams}:{searchParams:Promise<{page?:string;status?:string}>}){
 const user=await requireUser();if(user.role!=="STUDENT")redirect("/dashboard");
 await finalizeExpiredAttempts(user.id);
 const p=await searchParams,page=pageNumber(p.page),limit=20,now=new Date(),status=p.status==="done"?"done":p.status==="waiting"?"waiting":"all";
 const where={studentId:user.id,assignment:{teacher:{role:"TEACHER" as const,disabledAt:null}},task:{...(status==="done"?{attempts:{some:{userId:user.id,status:"COMPLETED" as const}}}:status==="waiting"?{cancelledAt:null,dueAt:{gt:now},attempts:{none:{userId:user.id,status:"COMPLETED" as const}}}:{})}};
 const [rows,count]=await Promise.all([prisma.taskRecipient.findMany({where,orderBy:[{task:{dueAt:"asc"}},{taskId:"asc"}],skip:(page-1)*limit,take:limit,select:{task:{select:{id:true,title:true,questionCount:true,dueAt:true,cancelledAt:true,group:{select:{name:true,teacher:{select:{name:true}}}},attempts:{where:{userId:user.id},select:{id:true,status:true,score:true}}}}}}),prisma.taskRecipient.count({where})]);
 return <div className="dashboard-page"><DashboardHeading title="Tugas saya" description="Latihan yang diberikan oleh guru bimbingan." actions={<Link className="btn btn-outline-primary btn-sm" href="/agenda">Agenda belajar</Link>}/><section className="dashboard-panel"><nav className="nav nav-pills mb-4 flex-wrap gap-2" aria-label="Filter tugas">{[["all","Semua"],["waiting","Perlu dikerjakan"],["done","Selesai"]].map(([v,label])=><Link key={v} className={"nav-link "+(v===status?"active":"")} aria-current={status===v?"page":undefined} href={"/tugas?status="+v}>{label}</Link>)}</nav>
 <div className="dashboard-list">{rows.map(({task:t})=>{const a=t.attempts[0],s=taskLabels[taskState(t,a,now)];return <Link href={"/tugas/"+t.id} key={t.id} className="dashboard-list-row items-start"><div className="min-w-0"><strong className="break-words">{t.title}</strong><p className="mt-1 text-xs text-slate-500">{t.group.name} · {t.group.teacher.name} · {t.questionCount} soal</p><p className="mt-1 text-xs text-slate-600">Tenggat {dateWib(t.dueAt)}</p></div><div className="text-right"><span className={"badge "+s.style}>{s.label}</span>{a?.status==="COMPLETED"&&<p className="mt-2 text-sm font-semibold">{Math.round(a.score)}/100</p>}</div></Link>})}</div>
 {!rows.length&&<DashboardEmpty title="Tidak ada tugas dalam daftar ini" description="Tugas baru muncul saat guru mengirimkannya. Kamu tetap dapat berlatih secara mandiri." action={<Link className="btn btn-outline-primary btn-sm" href="/bank-soal">Buka bank soal</Link>}/>}<PageNav page={page} total={count} limit={limit} href={n=>"/tugas?"+new URLSearchParams({status,page:String(n)})}/></section></div>;
}
