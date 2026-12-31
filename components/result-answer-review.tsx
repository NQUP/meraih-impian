import Image from "next/image";
import {MathText} from "./math-text";
import {answerDisplay} from "@/lib/question-types";
import type {QuizSnapshot} from "@/lib/quiz";
export function ResultAnswerReview({question:q,selected}:{question:QuizSnapshot["questions"][number];selected:string|null|undefined}){
 const chosen=new Set((selected??"").split(",").map(v=>v.trim()));
 const keys=new Set(q.correctAnswer.split(",").map(v=>v.trim()));
 return <>
 {q.imageUrl&&<div className="mt-4"><Image unoptimized src={q.imageUrl} width={720} height={440} alt="Gambar soal" className="max-h-80 w-auto max-w-full object-contain" referrerPolicy="no-referrer"/></div>}
 {q.options.length>0&&<ul className="mt-4 grid gap-2 sm:grid-cols-2 list-none p-0" aria-label="Pilihan jawaban">{q.options.map(o=><li key={o.label} className={"rounded-lg border p-3 text-sm "+(keys.has(o.label)?"border-emerald-400 bg-emerald-50 text-emerald-800":chosen.has(o.label)?"border-rose-400 bg-rose-50 text-rose-800":"bg-slate-50")}><strong>{o.label}. </strong><MathText text={o.content}/><div className="flex flex-wrap gap-2 mt-1 text-xs">{keys.has(o.label)&&<span className="font-semibold"><i className="fa-solid fa-check mr-1" aria-hidden="true"/>Kunci jawaban</span>}{chosen.has(o.label)&&<span className="font-semibold">Pilihanmu</span>}</div></li>)}</ul>}
 <div className="mt-4 grid gap-2 sm:grid-cols-2"><p className="rounded-lg bg-slate-50 p-3 text-sm"><strong>Jawabanmu:</strong> <MathText text={answerDisplay(q,selected)}/></p><p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"><strong>Jawaban benar:</strong> <MathText text={answerDisplay(q,q.correctAnswer,true)}/></p></div>
 </>;
}
