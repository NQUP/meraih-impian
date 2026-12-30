import Link from "next/link";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {QuizFavoriteButton} from "@/components/quiz-favorite-button";
import {FavoriteButton} from "@/components/favorite-button";
import {MathText} from "@/components/math-text";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {PageNav} from "@/components/workspace-controls";
import {pageNumber} from "@/lib/guided-learning";
export default async function FavoritesPage({searchParams}:{searchParams:Promise<{tab?:string;page?:string}>}){
 const user=await requireUser(),p=await searchParams,tab=p.tab==="questions"?"questions":"packages",limit=12;
 const questionWhere={userId:user.id,question:{status:"PUBLISHED" as const}},packageWhere={userId:user.id,quiz:{status:"PUBLISHED" as const}};
 const [questionCount,packageCount]=await Promise.all([prisma.favorite.count({where:questionWhere}),prisma.quizFavorite.count({where:packageWhere})]);
 const total=tab==="questions"?questionCount:packageCount,page=Math.min(pageNumber(p.page),Math.max(1,Math.ceil(total/limit)));
 const [favorites,packages]=await Promise.all([tab==="questions"?prisma.favorite.findMany({where:questionWhere,include:{question:{include:{subject:true,topic:true,options:true}}},orderBy:{createdAt:"desc"},skip:(page-1)*limit,take:limit}):[],tab==="packages"?prisma.quizFavorite.findMany({where:packageWhere,include:{quiz:{select:{id:true,title:true,slug:true}}},orderBy:{createdAt:"desc"},skip:(page-1)*limit,take:limit}):[]]);
 return <div className="dashboard-page"><DashboardHeading title="Favorit" description="Temukan kembali paket dan soal yang kamu simpan." actions={<Link href="/bank-soal" className="btn btn-outline-secondary btn-sm">Bank soal</Link>}/><section className="dashboard-panel"><nav className="nav nav-pills gap-2 mb-4" aria-label="Jenis favorit"><Link className={"nav-link "+(tab==="packages"?"active":"")} aria-current={tab==="packages"?"page":undefined} href="/favorit">Paket ({packageCount})</Link><Link className={"nav-link "+(tab==="questions"?"active":"")} aria-current={tab==="questions"?"page":undefined} href="/favorit?tab=questions">Soal ({questionCount})</Link></nav>
 {total?<div className="dashboard-list">{packages.map(({quiz:q})=><div key={q.id} className="dashboard-list-row"><div><Link className="font-semibold text-teal-800" href={"/latihan/"+q.slug}>{q.title}</Link></div><QuizFavoriteButton quizId={q.id} initiallyFavorite/></div>)}{favorites.map(({question:q})=><article key={q.id} className="border-b border-slate-200 py-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-500">{q.subject.name} · {q.topic?.name??"Umum"}</p><FavoriteButton questionId={q.id} initiallyFavorite/></div><p className="mt-2 font-semibold whitespace-pre-wrap break-words"><MathText text={q.content}/></p><details className="mt-3"><summary className="cursor-pointer text-sm font-semibold text-teal-800">Lihat pembahasan</summary><div className="mt-3 space-y-2 text-sm">{q.options.map(o=><p className={o.isCorrect?"font-semibold text-emerald-800":""} key={o.id}>{o.label}. <MathText text={o.content}/></p>)}<p className="whitespace-pre-wrap"><strong>Pembahasan: </strong><MathText text={q.explanation??"Belum tersedia"}/></p></div></details></article>)}</div>:<DashboardEmpty title={tab==="questions"?"Belum ada soal favorit":"Belum ada paket favorit"} description="Simpan soal dari pembahasan latihan atau simpan paket dari halaman detail paket." action={<Link href="/bank-soal" className="btn btn-primary btn-sm">Jelajahi bank soal</Link>}/>}
 <PageNav page={page} limit={limit} total={total} href={n=>"/favorit?"+new URLSearchParams({tab,page:String(n)})}/></section></div>;
}
