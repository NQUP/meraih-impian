import Link from "next/link";
import {redirect} from "next/navigation";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {recentAnswerHistory,outstandingMistakes} from "@/lib/learning-analytics";
import {randomPracticePool} from "@/lib/random-practice";
import {startRemedial} from "./actions";
import {DashboardHeading,DashboardPanel,DashboardEmpty} from "@/components/dashboard-ui";
import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
export default async function Remedial({searchParams}:{searchParams:Promise<{error?:string}>}){
 const user=await requireUser();if(user.role!=="STUDENT")redirect("/dashboard");
 const [p,history]=await Promise.all([searchParams,recentAnswerHistory(prisma,user.id)]);
 const mistakes=outstandingMistakes(history);
 const available=new Set((await prisma.question.findMany({where:{...randomPracticePool(new Date()),id:{in:mistakes.map(a=>a.questionId)}},select:{id:true}})).map(q=>q.id));
 const groups=new Map<string,{name:string;count:number}>();
 for(const a of mistakes){if(!available.has(a.questionId))continue;const q=a.question,g=groups.get(q.subjectId)??{name:q.subject.name,count:0};g.count++;groups.set(q.subjectId,g);}
 return <div className="dashboard-page"><DashboardHeading title="Latihan remedial" description="Ulangi soal yang jawaban terakhirnya salah atau kosong, dari maksimal 2.000 jawaban terakhir. Soal yang sudah kamu jawab benar tidak ditampilkan lagi." actions={<Link className="btn btn-outline-secondary btn-sm" href="/perkembangan">Perkembangan</Link>}/>{p.error&&<p role="alert" className="alert alert-warning">{p.error}</p>}<DashboardPanel title="Pelajaran yang perlu dilatih">{groups.size?<div className="dashboard-list">{[...groups].map(([id,g])=><div key={id} className="dashboard-list-row flex-wrap"><div><strong>{g.name}</strong><p className="text-sm text-slate-500">{g.count} soal perlu diulang · maksimal 30 per sesi</p></div><MutationForm action={startRemedial}><input type="hidden" name="subjectId" value={id}/><SubmitButton className="btn btn-primary btn-sm">Latih {Math.min(g.count,30)} soal</SubmitButton></MutationForm></div>)}</div>:<DashboardEmpty title="Tidak ada soal untuk remedial" description="Selesaikan latihan untuk menemukan soal yang perlu dipelajari lagi." action={<Link className="btn btn-primary btn-sm" href="/bank-soal">Mulai latihan</Link>}/>}</DashboardPanel></div>;
}
