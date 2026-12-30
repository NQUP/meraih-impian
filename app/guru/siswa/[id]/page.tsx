import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {z} from "zod";
import {prisma} from "@/lib/prisma";
import {requireUser} from "@/lib/auth";
import {DashboardHeading,DashboardPanel,MetricGrid,DashboardEmpty} from "@/components/dashboard-ui";
import {PageNav} from "@/components/workspace-controls";
import {dateWib,pageNumber} from "@/lib/guided-learning";
export default async function StudentProgress({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{page?:string}>}){
 const teacher=await requireUser();if(teacher.role!=="TEACHER")redirect("/dashboard");
 const {id}=await params;if(!z.string().uuid().safeParse(id).success)notFound();
 const student=await prisma.teacherAssignment.findFirst({where:{teacherId:teacher.id,studentId:id,student:{role:"STUDENT",disabledAt:null}},select:{student:{select:{name:true,class:{select:{name:true}},educationLevel:{select:{name:true}}}}}});
 if(!student)notFound();
 const page=pageNumber((await searchParams).page),limit=25,where={userId:id,status:"COMPLETED" as const,OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:new Date()}}}]};
 const [total,stats,rows]=await Promise.all([prisma.quizAttempt.count({where}),prisma.quizAttempt.aggregate({where,_avg:{score:true},_sum:{correctCount:true,totalCount:true}}),prisma.quizAttempt.findMany({where,orderBy:{completedAt:"desc"},skip:(page-1)*limit,take:limit,select:{id:true,score:true,correctCount:true,totalCount:true,completedAt:true,quiz:{select:{title:true,subject:{select:{name:true}}}},task:{select:{title:true,teacherId:true}}}})]);
 return <div className="dashboard-page"><Link href="/guru/siswa" className="text-sm text-teal-800 font-semibold">← Siswa bimbingan</Link><DashboardHeading title={student.student.name} description={[student.student.educationLevel?.name,student.student.class?.name].filter(Boolean).join(" · ")||"Perkembangan siswa"}/>
 <MetricGrid label="Ringkasan belajar" items={[{label:"Latihan selesai",value:total,icon:"fa-list-check"},{label:"Rata-rata nilai",value:total?Math.round(stats._avg.score??0):"—",icon:"fa-chart-line"},{label:"Akurasi",value:stats._sum.totalCount?Math.round((stats._sum.correctCount??0)/stats._sum.totalCount*100)+"%":"—",icon:"fa-check-circle"}]}/>
 <DashboardPanel title="Riwayat latihan" className="mt-4">{rows.length?<div className="overflow-auto"><table className="table table-hover align-middle mb-0 text-sm"><thead><tr><th>Paket</th><th>Nilai</th><th>Benar</th><th>Tanggal</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.task?.teacherId===teacher.id?r.task.title:r.quiz.title}<p className="text-xs text-slate-500">{r.quiz.subject.name}</p></td><td>{Math.round(r.score)}</td><td>{r.correctCount}/{r.totalCount}</td><td>{r.completedAt?dateWib(r.completedAt):"—"}</td></tr>)}</tbody></table></div>:<DashboardEmpty title="Belum ada hasil latihan"/>}<PageNav page={page} limit={limit} total={total} href={n=>"/guru/siswa/"+id+"?page="+n}/></DashboardPanel></div>;
}
