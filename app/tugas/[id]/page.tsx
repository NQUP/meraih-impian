import {MutationForm} from "@/components/mutation-form";
import {BackLink} from "@/components/workspace-controls";
import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {finalizeExpiredAttempts} from "@/lib/attempts";
import {DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {SubmitButton} from "@/components/submit-button";
import {Feedback} from "@/components/workspace-controls";
import {dateWib,taskState,taskLabels} from "@/lib/guided-learning";
import {startTask} from "../actions";
export default async function StudentTaskDetail({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{error?:string}>}){
 const user=await requireUser();if(user.role!=="STUDENT")redirect("/dashboard");
 const {id}=await params,p=await searchParams;if(!z.string().uuid().safeParse(id).success)notFound();
 await finalizeExpiredAttempts(user.id);
 const row=await prisma.taskRecipient.findFirst({where:{taskId:id,studentId:user.id,assignment:{teacher:{role:"TEACHER",disabledAt:null}}},select:{task:{select:{id:true,title:true,instructions:true,dueAt:true,cancelledAt:true,questionCount:true,quiz:{select:{slug:true,status:true,type:true,title:true}},group:{select:{name:true,teacher:{select:{name:true}}}},attempts:{where:{userId:user.id},select:{id:true,status:true,score:true}}}}}});
 if(!row)notFound();
 const t=row.task,a=t.attempts[0],status=taskState(t,a,new Date()),s=taskLabels[status];
 return <div className="dashboard-page max-w-3xl"><BackLink href="/tugas">Tugas saya</BackLink><DashboardHeading title={t.title} description={t.group.name+" · "+t.group.teacher.name}/><Feedback error={p.error}/>
 <DashboardPanel title="Petunjuk tugas"><span className={"badge "+s.style}>{s.label}</span><p className="mt-3 text-sm text-slate-600">Paket: {t.quiz.title}</p><p className="mt-2 text-sm"><strong>{t.questionCount} soal</strong> · 1 percobaan</p><p className="mt-2 text-sm">Tenggat: <strong>{dateWib(t.dueAt)}</strong></p>{t.instructions&&<p className="mt-4 whitespace-pre-wrap border-t pt-4">{t.instructions}</p>}
 <div className="mt-5">{status==="completed"&&a?<><p className="mb-3 text-xl font-semibold">Nilai: {Math.round(a.score)}/100</p><Link className="btn btn-primary" href={"/hasil/"+a.id}>Lihat hasil dan pembahasan</Link></>:status==="in_progress"&&a?<Link className="btn btn-primary" href={"/latihan/"+t.quiz.slug+"/kerjakan?attempt="+a.id}>Lanjutkan tugas</Link>:status==="pending"&&t.quiz.status==="PUBLISHED"&&t.quiz.type==="PRACTICE"?<MutationForm action={startTask}><input type="hidden" name="id" value={id}/><p className="mb-3 text-sm text-slate-600">Jawaban akan disimpan otomatis. Kirim sebelum tenggat berakhir.</p><SubmitButton pendingText="Membuka tugas…">Mulai tugas</SubmitButton></MutationForm>:<p className="alert alert-info">{status==="cancelled"?"Tugas dibatalkan oleh guru.":status==="overdue"?"Tenggat telah berakhir.":"Paket sedang tidak tersedia. Hubungi guru."}</p>}</div></DashboardPanel></div>;
}
