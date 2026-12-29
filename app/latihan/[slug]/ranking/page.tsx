import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export default async function RankingPage({params}:{params:Promise<{slug:string}>}){
 const session=await requireUser();const {slug}=await params;
 const quiz=await prisma.quiz.findFirst({where:{slug,status:"PUBLISHED",type:"TRYOUT"},select:{id:true,title:true,endsAt:true}});
 if(!quiz)notFound();
 const closed=!quiz.endsAt||quiz.endsAt<=new Date();
 // Aggregate each participant's best score; never reveal pupil names or identifiers.
 const base={quizId:quiz.id,ranked:true,status:"COMPLETED" as const};
 const [top,mine,total]=closed?await Promise.all([
  prisma.quizAttempt.groupBy({by:["userId"],where:base,_max:{score:true},orderBy:{_max:{score:"desc"}},take:10}),
  prisma.quizAttempt.aggregate({where:{...base,userId:session.id},_max:{score:true}}),
  prisma.quizAttempt.groupBy({by:["userId"],where:base}).then(a=>a.length),
 ]):[[],{_max:{score:null}},0];
 const rank=mine._max.score===null?null:1+await prisma.quizAttempt.groupBy({by:["userId"],where:{...base,score:{gt:mine._max.score}},_max:{score:true}}).then(a=>a.length);
 return <div className="mx-auto max-w-3xl px-5 py-10"><Link href={`/latihan/${slug}`} className="text-blue-700 font-bold">← Detail tryout</Link><h1 className="mt-4 text-3xl font-bold">Peringkat {quiz.title}</h1><p className="mt-3 text-slate-500">Nilai terbaik setiap peserta. Nilai sama berbagi peringkat; identitas tidak ditampilkan.</p>{!closed?<p className="mt-6 rounded-xl bg-amber-50 p-4">Peringkat tersedia setelah tryout ditutup.</p>:<><section className="my-6 rounded-2xl bg-indigo-700 p-6 text-white"><p>Peringkat kamu</p><strong className="text-4xl">{rank??"—"}</strong><p className="mt-2">{total} peserta · {mine._max.score===null?"Belum memiliki hasil":`Nilai terbaik ${Math.round(mine._max.score)}`}</p></section><section className="rounded-2xl border bg-white p-6"><h2 className="font-bold text-xl">10 nilai tertinggi</h2>{top.map((r,i)=><div key={i} className="border-b py-3 flex justify-between"><span>Peringkat {1+top.filter(t=>(t._max.score??0)>(r._max.score??0)).length}</span><strong>{Math.round(r._max.score??0)}</strong></div>)}{!top.length&&<p className="mt-3 text-slate-500">Belum ada nilai.</p>}</section></>}</div>
}
