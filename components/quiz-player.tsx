"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MathText } from "@/components/math-text";
import { BrandLogo } from "@/components/brand-logo";
import { useRouter } from "next/navigation";
type Question={id:string;content:string;imageUrl:string|null;options:{label:string;content:string}[]};

export function QuizPlayer({attemptId,title,expiresAt,serverNow,questions,initialAnswers}:{attemptId:string;title:string;expiresAt:string|null;serverNow:number;questions:Question[];initialAnswers:Record<string,string>}) {
  const router=useRouter();
  const [current,setCurrent]=useState(0);
  const [answers,setAnswers]=useState(initialAnswers);
  const latest=useRef(initialAnswers);
  const [marked,setMarked]=useState<string[]>([]);
  const [now,setNow]=useState(serverNow);
  const [busy,setBusy]=useState(false);
  const submitting=useRef(false);
  const queue=useRef<Promise<unknown>>(Promise.resolve());
  const [notice,setNotice]=useState("Jawaban tersimpan di server.");
  const [confirm,setConfirm]=useState(false);
  const [failed,setFailed]=useState(false);
  const deadline=expiresAt?new Date(expiresAt).getTime():null;
  const seconds=deadline===null?null:Math.max(0,Math.ceil((deadline-now)/1000));
  const expired=seconds===0;
  const question=questions[current];
  const count=questions.filter(q=>!!answers[q.id]).length;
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

  function choose(questionId:string,selectedLabel:string) {
    if(expired||submitting.current)return;
    latest.current={...latest.current,[questionId]:selectedLabel};
    setAnswers(latest.current);setNotice("Menyimpan jawaban…");
    queue.current=queue.current.catch(()=>undefined).then(async()=>{
      try {
        const r=await fetch(`/api/attempts/${attemptId}/answer`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({questionId,selectedLabel})});
        if(!r.ok)throw new Error();
        setNotice("Jawaban tersimpan di server.");
      }catch{setNotice("Belum tersimpan di server. Akan dikirim saat selesai selama waktu masih tersedia.");}
    });
  }

  function toggleMark(id:string){
    const next=marked.includes(id)?marked.filter(x=>x!==id):[...marked,id];
    setMarked(next);try{sessionStorage.setItem(storageKey,JSON.stringify(next));}catch{}
  }
  return <div className="min-h-screen bg-[#f4f7fc]">
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur"><div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
      <Link href="/dashboard" aria-label="Kembali ke ruang belajar" className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-600"><i className="fa-solid fa-arrow-left" aria-hidden="true"/><BrandLogo className="hidden sm:inline-flex" /><span className="sm:hidden">Ruang belajar</span></Link>
      <span className="hidden max-w-md truncate text-sm font-bold text-slate-900 sm:block">{title}</span>
      <div className={`rounded-xl px-4 py-2 text-sm font-bold tabular-nums ${seconds!==null&&seconds<60?"bg-rose-100 text-rose-700":"bg-indigo-50 text-indigo-700"}`}><i className="fa-regular fa-clock mr-2" aria-hidden="true"/>{seconds===null?"Tanpa batas waktu":`${Math.floor(seconds/60).toString().padStart(2,"0")}:${(seconds%60).toString().padStart(2,"0")}`}</div>
    </div></header>
    <main className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_310px]">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        {question?<><div className="flex flex-wrap items-center justify-between gap-3"><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">Soal {current+1} / {questions.length}</span><button type="button" aria-pressed={marked.includes(question.id)} onClick={()=>toggleMark(question.id)} className={`rounded-xl border px-3 py-2 text-xs font-semibold ${marked.includes(question.id)?"border-amber-300 bg-amber-50 text-amber-800":"border-slate-200 text-slate-600"}`}><i className="fa-solid fa-flag mr-2" aria-hidden="true"/>Ragu-ragu</button></div>
        <h1 className="my-6 whitespace-pre-wrap text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl"><MathText text={question.content.replace("[DATA DEMONSTRASI] ","")}/></h1>
        {question.imageUrl&&<div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-3"><a href={question.imageUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-blue-700">Buka ilustrasi soal</a><img src={question.imageUrl} alt="Ilustrasi pendukung soal" referrerPolicy="no-referrer" className="mt-2 max-h-72 max-w-full rounded-xl object-contain"/></div>}
        <div className="space-y-3">{question.options.map(option=><button key={option.label} type="button" disabled={busy||expired} aria-pressed={answers[question.id]===option.label} onClick={()=>choose(question.id,option.label)} className={`flex w-full items-center gap-4 rounded-2xl border-2 p-4 text-left transition disabled:opacity-60 ${answers[question.id]===option.label?"border-indigo-600 bg-indigo-50 text-indigo-800":"border-slate-100 bg-white text-slate-700 hover:border-indigo-200"}`}><span className={`grid size-9 shrink-0 place-items-center rounded-xl font-bold ${answers[question.id]===option.label?"bg-indigo-600 text-white":"bg-slate-100"}`}>{option.label}</span><span className="whitespace-pre-wrap"><MathText text={option.content}/></span>{answers[question.id]===option.label&&<i className="fa-solid fa-check ml-auto" aria-hidden="true"/>}</button>)}</div>
        <div className="mt-8 flex justify-between gap-3"><button type="button" disabled={current===0} onClick={()=>setCurrent(c=>c-1)} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold disabled:opacity-40">Sebelumnya</button><button type="button" onClick={()=>current===questions.length-1?setConfirm(true):setCurrent(c=>c+1)} className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white">{current===questions.length-1?"Periksa jawaban":"Selanjutnya"}</button></div>
        </>:<p>Soal tidak tersedia. Hubungi pengelola atau akhiri sesi ini.</p>}
        <p aria-live="polite" className={`mt-5 text-sm ${failed?"text-rose-700":"text-slate-600"}`}>{notice}</p>
        {expired&&<p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Waktu selesai. Hanya jawaban yang diterima server sebelum batas waktu yang dihitung.</p>}
      </section>
      <aside className="self-start rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
        <h2 className="text-lg font-bold">Progres latihan</h2><p className="mt-1 text-sm text-slate-500">{count} dari {questions.length} terjawab</p><div className="mt-4 h-2 rounded-full bg-slate-100"><div style={{width:`${progress}%`}} className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500"/></div>
        <div className="my-6 grid grid-cols-5 gap-2">{questions.map((q,i)=><button aria-label={`Soal ${i+1}${marked.includes(q.id)?", ragu-ragu":""}`} type="button" key={q.id} onClick={()=>setCurrent(i)} className={`aspect-square rounded-xl text-sm font-bold ${i===current?"ring-2 ring-indigo-600 ring-offset-2":""} ${marked.includes(q.id)?"bg-amber-100 text-amber-800":answers[q.id]?"bg-indigo-100 text-indigo-800":"bg-slate-100 text-slate-600"}`}>{i+1}</button>)}</div>
        <div className="mb-5 flex flex-wrap gap-3 text-xs text-slate-500"><span><b className="mr-1 inline-block size-3 rounded bg-indigo-100"/>Terjawab</span><span><b className="mr-1 inline-block size-3 rounded bg-amber-100"/>Ragu</span><span><b className="mr-1 inline-block size-3 rounded bg-slate-100"/>Kosong</span></div>
        <button type="button" disabled={busy} onClick={()=>expired?void submit():setConfirm(true)} className="w-full rounded-xl bg-indigo-600 py-3.5 font-bold text-white disabled:opacity-50">{busy?"Mengirim…":failed?"Coba kumpulkan lagi":"Kumpulkan jawaban"}</button>
      </aside>
    </main>
    {confirm&&<div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4" onClick={()=>setConfirm(false)}><section role="dialog" aria-modal="true" aria-label="Konfirmasi pengumpulan" onClick={e=>e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-bold">Siap mengumpulkan?</h2><p className="mt-3 text-slate-600">{count} terjawab, {questions.length-count} belum dijawab, dan {marked.length} ditandai ragu-ragu. Jawaban tidak bisa diubah setelah dikumpulkan.</p><div className="mt-6 flex gap-3"><button autoFocus type="button" onClick={()=>setConfirm(false)} className="flex-1 rounded-xl border border-slate-200 py-3 font-semibold">Periksa lagi</button><button type="button" onClick={()=>{setConfirm(false);void submit();}} className="flex-1 rounded-xl bg-indigo-600 py-3 font-semibold text-white">Kumpulkan</button></div></section></div>}
  </div>;
}
