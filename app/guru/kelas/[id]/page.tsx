import {BackLink} from "@/components/workspace-controls";
import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {z} from "zod";
import {prisma} from "@/lib/prisma";
import {requireUser} from "@/lib/auth";
import {DashboardHeading,DashboardPanel,DashboardEmpty} from "@/components/dashboard-ui";
import {GroupForm} from "@/components/group-form";
import {Feedback} from "@/components/workspace-controls";
export default async function GroupDetail({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{message?:string;error?:string;edit?:string}>}){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const {id}=await params;const p=await searchParams;if(!z.string().uuid().safeParse(id).success)notFound();
 const group=await prisma.studyGroup.findFirst({where:{id,teacherId:user.id},include:{members:{where:{assignment:{student:{role:"STUDENT",disabledAt:null}}},include:{assignment:{include:{student:{select:{id:true,name:true,class:{select:{name:true}}}}}}}},tasks:{orderBy:{createdAt:"desc"},take:8,select:{id:true,title:true,dueAt:true,cancelledAt:true,_count:{select:{recipients:true}}}}}});
 if(!group)notFound();
 const assignments=p.edit==="1"?await prisma.teacherAssignment.findMany({where:{teacherId:user.id,student:{role:"STUDENT",disabledAt:null}},select:{student:{select:{id:true,name:true,class:{select:{name:true}}}}},orderBy:{student:{name:"asc"}}}):[];
 return <div className="dashboard-page"><BackLink href="/guru/kelas">Kelas bimbingan</BackLink><DashboardHeading title={group.name} description={group.members.length+" siswa aktif"} actions={<><Link href={"?edit=1"} className="btn btn-outline-secondary btn-sm">Edit kelas</Link><Link href={"/guru/tugas/baru?kelas="+id} className="btn btn-primary btn-sm">+ Buat tugas</Link></>}/><Feedback message={p.message} error={p.error}/>
 {p.edit==="1"&&<DashboardPanel title="Edit nama dan anggota" action={<Link href={"/guru/kelas/"+id} className="btn btn-outline-secondary btn-sm">Batal</Link>}><GroupForm students={assignments.map(({student:s})=>({id:s.id,name:s.name,className:s.class?.name??"Kelas belum dipilih"}))} initial={{id,name:group.name,selected:group.members.map(m=>m.studentId)}}/></DashboardPanel>}
 <div className="dashboard-split mt-4"><DashboardPanel title="Siswa" description="Anggota saat ini">{group.members.length?<div className="dashboard-list">{group.members.map(m=><Link key={m.studentId} href={"/guru/siswa/"+m.studentId} className="dashboard-list-row"><div><strong>{m.assignment.student.name}</strong><p className="mt-1 text-xs text-slate-500">{m.assignment.student.class?.name??"Umum"}</p></div><span className="text-teal-800">Progres</span></Link>)}</div>:<DashboardEmpty title="Kelas masih kosong" action={<Link className="btn btn-outline-primary btn-sm" href="?edit=1">Tambah anggota</Link>}/>}</DashboardPanel><DashboardPanel title="Tugas terbaru" action={<Link href={"/guru/tugas?kelas="+id} className="btn btn-outline-primary btn-sm">Lihat semua</Link>}>{group.tasks.length?<div className="dashboard-list">{group.tasks.map(t=><Link className="dashboard-list-row" href={"/guru/tugas/"+t.id} key={t.id}><div><strong>{t.title}</strong><p className="text-xs text-slate-500 mt-1">{t._count.recipients} penerima{t.cancelledAt?" · Dibatalkan":""}</p></div><i className="fa-solid fa-chevron-right" aria-hidden="true"/></Link>)}</div>:<DashboardEmpty title="Belum ada tugas" description="Pilih paket latihan terbit untuk kelas ini."/>}</DashboardPanel></div></div>;
}
