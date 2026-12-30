"use client";
import {PendingLabel} from "@/components/loading-indicator";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MathText } from "@/components/math-text";
import { BrandLogo } from "@/components/brand-logo";
import {questionTypeLabels,type QuestionType} from "@/lib/question-types";
import { useRouter } from "next/navigation";
type Question={id:string;content:string;imageUrl:string|null;questionType:QuestionType;options:{label:string;content:string}[]};

export function QuizPlayer({attemptId,title,expiresAt,serverNow,questions,initialAnswers}:{attemptId:string;title:string;expiresAt:string|null;serverNow:number;questions:Question[];initialAnswers:Record<string,string|null>}) {
  const router=useRouter();
  const [current,setCurrent]=useState(0);
  const [answers,setAnswers]=useState(initialAnswers);
  const latest=useRef(initialAnswers);
  const [marked,setMarked]=useState<string[]>([]);
  const [now,setNow]=useState(serverNow);
  const [busy,setBusy]=useState(false);
  const submitting=useRef(false);
  const queue=useRef<Promise<unknown>>(Promise.resolve());
  const pendingText=useRef(new Map<string,ReturnType<typeof setTimeout>>());
  const [notice,setNotice]=useState("Jawaban tersimpan di server.");
  const [confirm,setConfirm]=useState(false);
  const [failed,setFailed]=useState(false);
  const deadline=expiresAt?new Date(expiresAt).getTime():null;
  const seconds=deadline===null?null:Math.max(0,Math.ceil((deadline-now)/1000));
  const expired=seconds===0;
  const question=questions[current];
  const count=questions.filter(q=>!!answers[q.id]?.trim()).length;
  const progress=questions.length?count/questions.length*100:0;
  const storageKey=`mi-attempt:${attemptId}`;

  useEffect(()=>{
    const start=performance.now();
    const tick=()=>setNow(serverNow+performance.now()-start);
    const timer=window.setInterval(tick,500);
    window.addEventListener("focus",tick);
    return ()=>{window.clearInterval(timer);window.removeEventListener("focus",tick);};
  },[serverNow]);
  useEffect(()=>{
    const timer=window.setTimeout(()=>{try {const saved=JSON.parse(sessionStorage.getItem(storageKey)??"[]");if(Array.isArray(saved))setMarked(saved.filter((x):x is string=>typeof x==="string"));}catch{}},0);
    return ()=>window.clearTimeout(timer);
  },[storageKey]);

  async function submit() {
    if(submitting.current)return;
    submitting.current=true;setBusy(true);setFailed(false);
    try {
      for(const timer of pendingText.current.values())clearTimeout(timer);
      pendingText.current.clear();
      await queue.current;
      const response=await fetch(`/api/attempts/${attemptId}/submit`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({answers:Object.entries(latest.current).map(([questionId,selectedLabel])=>({questionId,selectedLabel}))})});
      if(!response.ok)throw new Error("Submit failed");
      try{sessionStorage.removeItem(storageKey);}catch{}
      router.replace(`/hasil/${attemptId}`);
    }catch{setFailed(true);setNotice("Pengumpulan gagal. Periksa koneksi lalu coba lagi.");}
    finally{submitting.current=false;setBusy(false);}
  }

  useEffect(()=>{
    if(expired)void submit();
    // Trigger once when the authoritative deadline is reached; user may retry manually.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[expired]);

  function choose(questionId:string,selectedLabel:string|null,debounce=false) {
    if(expired||submitting.current)return;
    latest.current={...latest.current,[questionId]:selectedLabel};
    setAnswers(latest.current);setNotice("Menyimpan jawaban…");
    const previous=pendingText.current.get(questionId);if(previous)clearTimeout(previous);
    const save=()=>{pendingText.current.delete(questionId);queue.current=queue.current.catch(()=>undefined).then(async()=>{
      try {
        const r=await fetch(`/api/attempts/${attemptId}/answer`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({questionId,selectedLabel})});
        if(!r.ok)throw new Error();
        setNotice("Jawaban tersimpan di server.");
      }catch{setNotice("Belum tersimpan di server. Akan dikirim saat selesai selama waktu masih tersedia.");}
    });};
    if(debounce)pendingText.current.set(questionId,setTimeout(save,300));else save();
  }

  function toggleMark(id:string){
    const next=marked.includes(id)?marked.filter(x=>x!==id):[...marked,id];
    setMarked(next);try{sessionStorage.setItem(storageKey,JSON.stringify(next));}catch{}
  }
  return <div className="min-h-screen bg-[#f4f7fc]">
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white backdrop-blur"><div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
      <Link href="/dashboard" aria-label="Kembali ke ruang belajar" className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-600"><i className="fa-solid fa-arrow-left" aria-hidden="true"/><BrandLogo className="hidden sm:inline-flex" /><span className="sm:hidden">Ruang belajar</span></Link>
      <span className="hidden max-w-md truncate text-sm font-bold text-slate-900 sm:block">{title}</span>
      <div className={`rounded-lg px-4 py-2 text-sm font-bold tabular-nums ${seconds!==null&&seconds<60?"bg-rose-100 text-rose-700":"bg-teal-50 text-teal-800"}`}><i className="fa-regular fa-clock mr-2" aria-hidden="true"/>{seconds===null?"Tanpa batas waktu":seconds>=86400?`${Math.floor(seconds/86400)}h ${Math.floor(seconds%86400/3600)}j`:seconds>=3600?`${Math.floor(seconds/3600)}j ${Math.floor(seconds%3600/60)}m`:`${Math.floor(seconds/60).toString().padStart(2,"0")}:${(seconds%60).toString().padStart(2,"0")}`}</div>
    </div></header>
    <main className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_310px]">
      <section className="rounded-lg border border-slate-200 bg-white p-5 sm:p-8">
        {question?<><div className="flex flex-wrap items-center justify-between gap-3"><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">Soal {current+1} / {questions.length}</span><button type="button" aria-pressed={marked.includes(question.id)} onClick={()=>toggleMark(question.id)} className={`btn btn-sm ${marked.includes(question.id)?"btn-warning":"btn-outline-secondary"}`}><i className="fa-solid fa-flag mr-2" aria-hidden="true"/>Ragu-ragu</button></div>
        <h1 className="my-6 whitespace-pre-wrap text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl"><MathText text={question.content.replace("[DATA DEMONSTRASI] ","")}/></h1>
        {question.imageUrl&&<div className="mb-6 rounded-lg border border-slate-200 bg-slate-50 p-3"><a href={question.imageUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-teal-800">Buka ilustrasi soal</a><img src={question.imageUrl} alt="Ilustrasi pendukung soal" referrerPolicy="no-referrer" className="mt-2 max-h-72 max-w-full rounded-lg object-contain"/></div>}
        <p className="mb-3 text-sm text-slate-600">{questionTypeLabels[question.questionType]} · {question.questionType==="SHORT_ANSWER"?"Ketik jawaban singkat.":question.questionType==="MULTIPLE_CHOICE"?"Pilih semua jawaban yang benar.":"Pilih satu jawaban."}</p>
        {question.questionType==="SHORT_ANSWER"?<label className="block"><span className="form-label">Jawabanmu</span><input key={question.id} className="form-control" maxLength={200} autoComplete="off" disabled={busy||expired} value={answers[question.id]??""} onChange={e=>choose(question.id,e.target.value,true)} onBlur={()=>{if(pendingText.current.has(question.id))choose(question.id,latest.current[question.id]??null);}}/></label>:<div className="space-y-3">{question.options.map(option=>{const selected=answers[question.id]?.split(",").includes(option.label)??false;return <button key={option.label} type="button" disabled={busy||expired} aria-pressed={selected} onClick={()=>{const values=latest.current[question.id]?.split(",").filter(Boolean)??[];choose(question.id,question.questionType==="MULTIPLE_CHOICE"?(selected?values.filter(v=>v!==option.label):[...values,option.label]).sort().join(",")||null:option.label);}} className={`btn flex w-full items-center gap-3 p-3 text-left ${selected?"btn-outline-primary active":"btn-outline-secondary"}`}><span className="grid size-8 shrink-0 place-items-center rounded border font-semibold">{option.label}</span><span className="whitespace-pre-wrap"><MathText text={option.content}/></span>{selected&&<i className="fa-solid fa-check ml-auto" aria-hidden="true"/>}</button>;})}</div>}
        <button type="button" className="btn btn-sm btn-outline-secondary mt-3" disabled={busy||expired||!answers[question.id]} onClick={()=>choose(question.id,null)}>Kosongkan jawaban</button>
        <div className="mt-8 flex justify-between gap-3"><button type="button" disabled={current===0} onClick={()=>setCurrent(c=>c-1)} className="btn btn-outline-secondary">Sebelumnya</button><button type="button" onClick={()=>current===questions.length-1?setConfirm(true):setCurrent(c=>c+1)} className="btn btn-primary">{current===questions.length-1?"Periksa jawaban":"Selanjutnya"}</button></div>
        </>:<p>Soal tidak tersedia. Hubungi pengelola atau akhiri sesi ini.</p>}
        <p aria-live="polite" className={`mt-5 text-sm ${failed?"text-rose-700":"text-slate-600"}`}>{notice}</p>
        {expired&&<p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Waktu selesai. Hanya jawaban yang diterima server sebelum batas waktu yang dihitung.</p>}
      </section>
      <aside className="self-start rounded-lg border border-slate-200 bg-white p-6 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold">Progres latihan</h2><p className="mt-1 text-sm text-slate-500">{count} dari {questions.length} terjawab</p><div className="mt-4 h-2 rounded-full bg-slate-100"><div style={{width:`${progress}%`}} className="h-full rounded-full bg-teal-700 transition-[width] duration-200"/></div>
        <div className="my-6 grid grid-cols-5 gap-2">{questions.map((q,i)=><button aria-label={`Soal ${i+1}${marked.includes(q.id)?", ragu-ragu":""}`} type="button" key={q.id} onClick={()=>setCurrent(i)} className={`btn btn-sm aspect-square ${i===current?"ring-2 ring-teal-700 ring-offset-2":""} ${marked.includes(q.id)?"btn-warning":answers[q.id]?"btn-primary":"btn-outline-secondary"}`}>{i+1}</button>)}</div>
        <div className="mb-5 flex flex-wrap gap-3 text-xs text-slate-500"><span><b className="mr-1 inline-block size-3 rounded bg-teal-700"/>Terjawab</span><span><b className="mr-1 inline-block size-3 rounded bg-yellow-400"/>Ragu</span><span><b className="mr-1 inline-block size-3 rounded border border-slate-400 bg-white"/>Kosong</span></div>
        <button type="button" disabled={busy} aria-busy={busy} onClick={()=>expired?void submit():setConfirm(true)} className="btn btn-primary w-full"><PendingLabel pending={busy} pendingText="Mengirim…">{failed?"Coba kumpulkan lagi":"Kumpulkan jawaban"}</PendingLabel></button>
      </aside>
    </main>
    {confirm&&<div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4" onClick={()=>setConfirm(false)}><section role="dialog" aria-modal="true" aria-label="Konfirmasi pengumpulan" onClick={e=>e.stopPropagation()} className="w-full max-w-md rounded-lg bg-white p-6 mi-dialog-enter"><h2 className="text-xl font-bold">Siap mengumpulkan?</h2><p className="mt-3 text-slate-600">{count} terjawab, {questions.length-count} belum dijawab, dan {marked.length} ditandai ragu-ragu. Jawaban tidak bisa diubah setelah dikumpulkan.</p><div className="mt-6 flex gap-3"><button autoFocus type="button" onClick={()=>setConfirm(false)} className="btn btn-outline-secondary flex-1">Periksa lagi</button><button type="button" onClick={()=>{setConfirm(false);void submit();}} className="btn btn-primary flex-1">Kumpulkan</button></div></section></div>}
  </div>;
}
