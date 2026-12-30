import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/page-intro";
import { startQuizAction } from "@/app/actions";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { tryoutWindowError } from "@/lib/tryout";
import { QuizFavoriteButton } from "@/components/quiz-favorite-button";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;const quiz=await prisma.quiz.findFirst({where:{slug,status:"PUBLISHED"},select:{title:true,description:true}});
 return quiz?{title:quiz.title,description:quiz.description??"Latihan soal Meraih Impian.",alternates:{canonical:`/latihan/${slug}`}}:{title:"Paket tidak ditemukan",robots:{index:false}};
}
const wib=(date:Date)=>date.toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB";
export default async function QuizDetailPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const [quiz,session]=await Promise.all([prisma.quiz.findFirst({where:{slug,status:"PUBLISHED",quizQuestions:{some:{},none:{question:{status:{not:"PUBLISHED"}}}}},include:{subject:true,topic:true,_count:{select:{quizQuestions:true}}}}),getSession()]);
 if(!quiz)notFound();
 const [active,used,favorite]=session?await Promise.all([
  prisma.quizAttempt.findFirst({where:{quizId:quiz.id,userId:session.id,taskId:null,status:"IN_PROGRESS"},select:{id:true}}),
  prisma.quizAttempt.count({where:{quizId:quiz.id,userId:session.id,ranked:true}}),
  prisma.quizFavorite.findUnique({where:{userId_quizId:{userId:session.id,quizId:quiz.id}}})
 ]):[null,0,null];
 const material=quiz.topicId?await prisma.learningMaterial.findFirst({where:{topicId:quiz.topicId,status:"PUBLISHED"},select:{id:true,title:true}}):null;
 const schedule=quiz.type==="TRYOUT"?tryoutWindowError(quiz,new Date()):null;
 const error=(quiz.type==="TRYOUT"&&session&&session.role!=="STUDENT"?"Tryout hanya dapat diikuti oleh siswa.":null)??schedule??(quiz.maxAttempts&&used>=quiz.maxAttempts?"Batas percobaan sudah tercapai.":null);
 return <><PageIntro eyebrow={quiz.type==="TRYOUT"?"Detail tryout":"Detail latihan"} title={quiz.title} description={quiz.description??"Latihan siap dikerjakan."} crumbs={[{label:"Bank Soal",href:"/bank-soal"},{label:quiz.title}]}/><section className="content-section"><div className="shell quiz-layout"><aside className="quiz-info"><span className="tag tag-green">{quiz.subject.name}</span><span className="tag tag-green">Gratis</span><h2 className="text-xl font-bold mt-3">Siap menguji pemahamanmu?</h2><div className="quiz-facts"><span>{quiz._count.quizQuestions} soal</span><span>{quiz.type==="TRYOUT"?`${quiz.durationMinutes} menit`:"Tanpa batas waktu"}</span><span>Target {quiz.passingScore}</span></div>{quiz.startsAt&&<p>Mulai: {wib(quiz.startsAt)}</p>}{quiz.endsAt&&<p>Berakhir: {wib(quiz.endsAt)}</p>}{quiz.maxAttempts&&<p>Percobaan: {used}/{quiz.maxAttempts}</p>}{session&&<QuizFavoriteButton quizId={quiz.id} initiallyFavorite={!!favorite}/>}
 <div className="mt-5">{active?<Link className="btn btn-primary w-fit" href={`/latihan/${slug}/kerjakan?attempt=${active.id}`}>Lanjutkan sesi</Link>:!session?<Link className="btn btn-primary w-fit" href="/login">Login untuk mulai</Link>:error?<p className="rounded-lg bg-amber-50 p-3 text-amber-800">{error}</p>:<MutationForm action={startQuizAction}><input type="hidden" name="quizId" value={quiz.id}/><SubmitButton className="btn btn-primary w-fit" pendingText="Menyiapkan latihan…">Mulai {quiz.type==="TRYOUT"?"tryout":"latihan"}</SubmitButton></MutationForm>}</div>
 {quiz.type==="TRYOUT"&&session&&<Link className="mt-3 block text-teal-800 font-semibold" href={`/latihan/${slug}/ranking`}>Peringkat peserta (anonim)</Link>}</aside><article className="card"><h3>Petunjuk</h3><p>Jawaban disimpan dan dinilai di server. Waktu tryout terus berjalan sejak sesi dimulai. Untuk tryout terjadwal, pembahasan tersedia setelah jadwal berakhir.</p>{quiz.topic&&<p className="meta mt-3">Topik: {quiz.topic.name}</p>}{material&&<Link className="btn btn-outline-primary mt-4" href={"/materi/"+material.id}>Pelajari materi: {material.title}</Link>}</article></div></section></>
}
