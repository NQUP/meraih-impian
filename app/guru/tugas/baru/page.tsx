import Link from "next/link";
import {redirect} from "next/navigation";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {TaskForm} from "@/components/task-form";
import {cleanQuery} from "@/lib/guided-learning";
export default async function NewTask({searchParams}:{searchParams:Promise<{q?:string;kelas?:string}>}){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 const p=await searchParams,q=cleanQuery(p.q);
 const eligible={assignment:{student:{role:"STUDENT" as const,disabledAt:null}}};
 const where={status:"PUBLISHED" as const,type:"PRACTICE" as const,quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED" as const}}}},...(q?{OR:[{title:{contains:q,mode:"insensitive" as const}},{subject:{name:{contains:q,mode:"insensitive" as const}}}]}:{})};
 const [groups,quizzes,count]=await Promise.all([prisma.studyGroup.findMany({where:{teacherId:user.id,members:{some:eligible}},orderBy:{name:"asc"},include:{_count:{select:{members:{where:eligible}}}}}),prisma.quiz.findMany({where,orderBy:{title:"asc"},take:60,select:{id:true,title:true,subject:{select:{name:true,educationLevel:{select:{name:true}},class:{select:{name:true}}}},_count:{select:{quizQuestions:true}}}}),prisma.quiz.count({where})]);
 return <div className="dashboard-page max-w-4xl"><Link href="/guru/tugas" className="text-sm font-semibold text-teal-800">← Daftar tugas</Link><DashboardHeading title="Buat tugas" description="Gunakan paket latihan yang sudah diterbitkan. Tugas dikirim ke anggota kelas saat ini."/>
 {!groups.length&&<p className="alert alert-warning mb-4">Belum ada kelas dengan siswa aktif. <Link href="/guru/kelas" className="font-semibold">Kelola kelas</Link> terlebih dahulu.</p>}
 <DashboardPanel title="Cari paket latihan"><form className="flex gap-2"><input type="hidden" name="kelas" value={p.kelas??""}/><input name="q" aria-label="Cari judul paket atau pelajaran" className="form-control flex-1 min-w-0" defaultValue={q} placeholder="Cari judul atau pelajaran"/><button className="btn btn-outline-primary">Cari</button></form><p className="mt-2 text-xs text-slate-500">{count} paket ditemukan{count>60?"; perjelas pencarian untuk paket lainnya.":"."} {!count&&"Terbitkan paket melalui admin terlebih dahulu."}</p></DashboardPanel>
 <DashboardPanel title="Detail tugas" className="mt-4"><TaskForm groups={groups.map(g=>({id:g.id,name:g.name,count:g._count.members}))} quizzes={quizzes.map(q=>({id:q.id,title:q.title,label:q.subject.educationLevel.name+" "+(q.subject.class?.name??"")+" · "+q.subject.name,count:q._count.quizQuestions}))} groupId={groups.some(g=>g.id===p.kelas)?p.kelas!:""}/></DashboardPanel></div>;
}
