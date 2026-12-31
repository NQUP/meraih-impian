"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {captureQuestionDraft,readQuestionDraft,type DraftValues} from "@/lib/question-draft";

// Local recovery is scoped to a single browser tab and the currently signed-in
// account/version. It never publishes or sends unfinished data to the server.
export function QuestionDraftFrame({storageKey,render}:{storageKey:string;render:(values:DraftValues)=>ReactNode}){
 const root=useRef<HTMLDivElement>(null),old=useRef<DraftValues|null>(null),baseline=useRef<string|null>(null);
 const [offer,setOffer]=useState<DraftValues|null>(null),[restored,setRestored]=useState<DraftValues>({}),[revision,setRevision]=useState(0),[saved,setSaved]=useState(false);
 useEffect(()=>{
  try{old.current=readQuestionDraft(sessionStorage.getItem(storageKey),Date.now());}catch{old.current=null;}
  const announce=window.setTimeout(()=>setOffer(old.current),0);
  function capture(){
   if(old.current)return;
   const form=root.current?.querySelector("form");
   if(!form||form.querySelector('[data-visual-math-loaded="false"]'))return;
   const data=captureQuestionDraft(new FormData(form)),serialized=JSON.stringify(data);
   if(baseline.current===null){baseline.current=serialized;return;}
   if(baseline.current===serialized)return;
   try{sessionStorage.setItem(storageKey,JSON.stringify({at:Date.now(),data}));baseline.current=serialized;setSaved(true);}catch{/* session storage is optional */}
  }
  capture();
  const timer=window.setInterval(capture,250);
  window.addEventListener("pagehide",capture);
  const node=root.current;node?.addEventListener("submit",capture,true);
  return ()=>{clearTimeout(announce);clearInterval(timer);window.removeEventListener("pagehide",capture);node?.removeEventListener("submit",capture,true);};
 },[storageKey]);
 function restore(){
  if(!offer)return;
  old.current=null;baseline.current=null;setRestored(offer);setOffer(null);setRevision(n=>n+1);setSaved(true);
 }
 function discard(){
  try{sessionStorage.removeItem(storageKey);}catch{/* unavailable */}
  old.current=null;baseline.current=null;setOffer(null);setSaved(false);
 }
 return <div ref={root}>
 {offer?<div className="alert alert-info flex flex-wrap items-center justify-between gap-2 text-sm"><span>Ditemukan draf lokal dari sesi ini. Gambar file harus dipilih ulang.</span><div className="flex gap-2"><button type="button" className="btn btn-primary btn-sm" onClick={restore}>Pulihkan draf</button><button type="button" className="btn btn-outline-secondary btn-sm" onClick={discard}>Abaikan</button></div></div>:<p className="mb-3 text-xs text-slate-500" role="status">{saved?"Draf lokal tersimpan di tab ini.":"Isian teks disimpan sementara di tab ini saat kamu mengetik."} Belum tersimpan ke bank soal sampai tombol simpan ditekan.</p>}
 <div key={revision}>{render(restored)}</div></div>;
}
export function ClearQuestionDraft({storageKey}:{storageKey:string}){
 useEffect(()=>{try{sessionStorage.removeItem(storageKey);}catch{/* unavailable */}const url=new URL(window.location.href);url.searchParams.delete("draftSaved");window.history.replaceState(null,"",url.pathname+url.search+url.hash);},[storageKey]);return null;
}
