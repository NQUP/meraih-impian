"use client";
import {createSubmissionGate} from "@/lib/submission-gate";
import {PendingLabel} from "@/components/loading-indicator";
import { useRef,useState } from "react";
export function QuestionImageField({initial=""}:{initial?:string}){
 const [url,setUrl]=useState(initial);const [pending,setPending]=useState(false);const [notice,setNotice]=useState("");
 const gate=useRef(createSubmissionGate());
 async function upload(file:File){
  if(!gate.current.acquire())return;
  setPending(true);setNotice("");
  try{const data=new FormData();data.set("file",file);const r=await fetch("/api/admin/media",{method:"POST",body:data});const result=await r.json();if(!r.ok)throw new Error(result.error);setUrl(result.url);setNotice("Gambar tersimpan. Simpan soal untuk menggunakannya.");}catch(e){setNotice(e instanceof Error?e.message:"Unggah gagal.");}finally{gate.current.release();setPending(false);}
 }
 return <div className="field field-wide"><label htmlFor="question-image">Gambar soal (opsional)</label><input name="imageUrl" type="hidden" value={url}/><input className="form-control" id="question-image" type="file" accept="image/png,image/jpeg,image/webp" disabled={pending} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);}}/><p className="text-xs text-slate-500" role="status"><PendingLabel pending={pending} pendingText="Mengunggah…">{notice||"PNG, JPEG, WebP, maksimal 500 KB. Tunggu hingga unggahan selesai sebelum menyimpan soal."}</PendingLabel></p>{url&&<div className="flex items-center gap-4"><img src={url} referrerPolicy="no-referrer" alt="Preview gambar soal" className="max-h-32 max-w-40 rounded-lg object-contain"/><button type="button" onClick={()=>setUrl("")} className="btn btn-outline-danger btn-sm">Lepas gambar</button></div>}</div>
}
