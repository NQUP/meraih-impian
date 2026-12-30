import {BackLink} from "@/components/workspace-controls";
import Link from "next/link";
import {redirect} from "next/navigation";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {TaskForm} from "@/components/task-form";
import {findTaskPackages} from "@/app/guru/tugas/actions";
export default async function NewTask({searchParams}:{searchParams:Promise<{q?:string;kelas?:string}>}){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const p=await searchParams;
 const eligible={assignment:{student:{role:"STUDENT" as const,disabledAt:null}}};
 const [groups,packages]=await Promise.all([prisma.studyGroup.findMany({where:{teacherId:user.id,members:{some:eligible}},orderBy:{name:"asc"},include:{_count:{select:{members:{where:eligible}}}}}),findTaskPackages(p.q??"")]);
 return <div className="dashboard-page max-w-4xl"><BackLink href="/guru/tugas">Daftar tugas</BackLink><DashboardHeading title="Buat tugas" description="Gunakan paket latihan yang sudah diterbitkan. Tugas dikirim ke anggota kelas saat ini."/>
 {!groups.length&&<p className="alert alert-warning mb-4">Belum ada kelas dengan siswa aktif. <Link href="/guru/kelas" className="font-semibold">Kelola kelas</Link> terlebih dahulu.</p>}
 <DashboardPanel title="Detail tugas"><TaskForm groups={groups.map(g=>({id:g.id,name:g.name,count:g._count.members}))} initialPackages={packages} initialQuery={p.q??""} groupId={groups.some(g=>g.id===p.kelas)?p.kelas!:""}/></DashboardPanel></div>;
}
