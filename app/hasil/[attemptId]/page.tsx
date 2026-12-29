import Link from "next/link";
import { MathText } from "@/components/math-text";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { snapshotSchema } from "@/lib/quiz";
import { retryMistakesAction } from "@/app/actions";
import { FavoriteButton } from "@/components/favorite-button";
import { z } from "zod";
export default async function ResultPage({params,searchParams}:{params:Promise<{attemptId:string}>;searchParams:Promise<{filter?:string}>}) {
  const [{attemptId},{filter="all"},session]=await Promise.all([params,searchParams,requireUser()]);
  if(!z.string().uuid().safeParse(attemptId).success)notFound();
  const attempt=await prisma.quizAttempt.findFirst({where:{id:attemptId,userId:session.id,status:"COMPLETED"},include:{answers:true,quiz:true}});
  if(!attempt)notFound();
  const snapshot=snapshotSchema.parse(attempt.snapshot);
  if(attempt.ranked&&attempt.quiz.endsAt&&attempt.quiz.endsAt>new Date())return <div className="mx-auto max-w-3xl px-5 py-12"><h1 className="text-3xl font-bold">Tryout selesai</h1><p className="mt-4 text-slate-600">Jawaban telah diterima. Nilai dan pembahasan akan tersedia setelah tryout ditutup pada {attempt.quiz.endsAt.toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})} WIB.</p><Link className="button mt-6" href="/hasil">Kembali ke riwayat</Link></div>;
  const answers=new Map(attempt.answers.map(a=>[a.questionId,a]));
  const questions=snapshot.questions.map((q,i)=>({q,i,a:answers.get(q.id)}));
  const filtered=questions.filter(({a})=>filter==="wrong"?!!a?.selectedLabel&&!a.isCorrect:filter==="correct"?a?.isCorrect:filter==="empty"?!a?.selectedLabel:true);
  const wrong=attempt.answers.filter(a=>a.selectedLabel&&!a.isCorrect).length;
  const empty=attempt.answers.filter(a=>!a.selectedLabel).length;
  const favorites=await prisma.favorite.findMany({where:{userId:session.id},select:{questionId:true}});
  const favoriteSet=new Set(favorites.map(f=>f.questionId));
  return <div className="mx-auto max-w-6xl px-5 py-8 lg:px-8">
    <Link href="/hasil" className="text-sm font-semibold text-indigo-700">← Riwayat latihan</Link>
    <section className="mt-5 grid gap-5 rounded-3xl bg-gradient-to-br from-indigo-700 to-violet-600 p-7 text-white sm:grid-cols-[1fr_auto] sm:p-10">
      <div><p className="text-sm font-semibold text-indigo-100">Hasil {snapshot.type==="TRYOUT"?"tryout":"latihan"}</p><h1 className="mt-3 text-3xl font-bold">{snapshot.title}</h1><p className="mt-3 text-indigo-100">{attempt.score>=snapshot.passingScore?"Target tercapai, kerja bagus!":"Tetap semangat, pelajari pembahasan dan coba kembali."}</p><div className="mt-6 flex flex-wrap gap-2 text-sm"><span className="rounded-lg bg-white/15 px-3 py-2">Target {snapshot.passingScore}</span><span className="rounded-lg bg-white/15 px-3 py-2">{snapshot.questions.length} soal</span></div></div>
      <div className="grid size-32 place-items-center self-center rounded-full border-8 border-white/25 bg-white/10"><div className="text-center"><strong className="text-4xl font-extrabold">{Math.round(attempt.score)}</strong><p className="text-xs">dari 100</p></div></div>
    </section>
    <div className="my-6 grid grid-cols-3 gap-3">{[["Benar",attempt.correctCount,"text-emerald-700"],["Salah",wrong,"text-rose-700"],["Kosong",empty,"text-slate-700"]].map(([label,value,color])=><div key={label} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-slate-500">{label}</p><strong className={`mt-2 block text-2xl ${color}`}>{value}</strong></div>)}</div>
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">Pembahasan</h2><nav className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">{[["all","Semua"],["wrong","Salah"],["correct","Benar"],["empty","Kosong"]].map(([key,label])=><Link key={key} className={`rounded-lg px-3 py-2 text-xs font-semibold ${filter===key?"bg-indigo-600 text-white":"text-slate-600"}`} href={`/hasil/${attemptId}?filter=${key}`}>{label}</Link>)}</nav></div>
    <div className="mt-5 space-y-4">{filtered.map(({q,i,a})=><article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" key={q.id}><div className="flex items-center justify-between"><span className={`rounded-full px-3 py-1 text-xs font-bold ${a?.isCorrect?"bg-emerald-50 text-emerald-700":"bg-amber-50 text-amber-800"}`}>Soal {i+1} · {a?.isCorrect?"Benar":a?.selectedLabel?"Salah":"Kosong"}</span><FavoriteButton questionId={q.id} initiallyFavorite={favoriteSet.has(q.id)}/></div><h3 className="mt-4 text-lg font-bold whitespace-pre-wrap"><MathText text={q.content.replace("[DATA DEMONSTRASI] ","")}/></h3><div className="mt-4 grid gap-2 sm:grid-cols-2"><p className="rounded-xl bg-slate-50 p-3 text-sm"><strong>Jawabanmu:</strong> <MathText text={q.options.find(o=>o.label===a?.selectedLabel)?.content??"Belum dijawab"}/></p><p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><strong>Jawaban benar:</strong> <MathText text={q.options.find(o=>o.label===q.correctAnswer)?.content??q.correctAnswer}/></p></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600"><strong>Pembahasan:</strong> <MathText text={q.explanation??"Belum tersedia."}/></p></article>)}
    {!filtered.length&&<p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">Tidak ada soal dalam filter ini.</p>}</div>
    {(wrong>0||empty>0)&&<form action={retryMistakesAction} className="mt-6"><input type="hidden" name="attemptId" value={attemptId}/><button className="button">Latih ulang soal salah dan kosong</button></form>}
    {attempt.ranked&&<Link className="button button-secondary mt-6 mr-3" href={`/latihan/${attempt.quiz.slug}/ranking`}>Lihat peringkat</Link>}<Link className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white" href={`/latihan/${attempt.quiz.slug}`}>Latihan kembali</Link>
  </div>;
}
