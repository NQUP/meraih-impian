"use client";

import {questionTypeLabels,type QuestionType} from "@/lib/question-types";
import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";

type Subject = {id:string;name:string;levelId:string;levelName:string;classId:string|null;className:string|null};
type Topic = {id:string;name:string;subjectId:string};
type Row = {code:string;content:string;correctAnswer:string;questionType:QuestionType;difficulty:number;options:{label:string;content:string;isCorrect:boolean}[];explanation:string};
const general="GENERAL";

function ConfirmImport({ count }: {count:number}){
 const {pending}=useFormStatus();
 return <button className="btn btn-primary w-fit" type="submit" disabled={pending}>{pending?"Mengimpor…":`Konfirmasi impor ${count} soal`}</button>;
}

export function ImportQuestionForm({subjects,topics,action,previewUrl}:{
 subjects:Subject[];
 topics:Topic[];
 action:(form:FormData)=>Promise<void>;
 previewUrl:string;
}){
 const [level,setLevel]=useState("");
 const [cls,setClass]=useState("");
 const [subject,setSubject]=useState("");
 const [topic,setTopic]=useState("");
 const [rows,setRows]=useState<Row[]>([]);
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const form=useRef<HTMLFormElement>(null),revision=useRef(0);
 const levels=[...new Map(subjects.map(s=>[s.levelId,s.levelName])).entries()];
 const classes=[...new Map(subjects.filter(s=>s.levelId===level).map(s=>[s.classId??general,s.className??"Umum"])).entries()];
 const available=subjects.filter(s=>s.levelId===level&&(s.classId??general)===cls);

 function changed(){revision.current++;setRows([]);setError("");}
 async function preview(){
  if(!form.current?.reportValidity())return;
  const rev=revision.current;setRows([]);setError("");setBusy(true);
  try{
   const res=await fetch(previewUrl,{method:"POST",body:new FormData(form.current)});
   const data=await res.json();
   if(rev!==revision.current)return;
   if(!res.ok)throw new Error(data.error??"Validasi gagal.");
   setRows(data.rows);
  }catch(e){
   if(rev===revision.current)setError(e instanceof Error?e.message:"Validasi gagal.");
  }finally{setBusy(false);}
 }
 if(!subjects.length)return <p className="alert alert-info">Mata pelajaran belum tersedia. Hubungi admin untuk menambahkan data master.</p>;
 return <form ref={form} action={action} className="form-grid" onChange={changed} onSubmit={e=>{if(!rows.length||busy)e.preventDefault();}}>
  <label className="field"><span>Jenjang</span><select className="form-select" value={level} required onChange={e=>{setLevel(e.target.value);setClass("");setSubject("");setTopic("");}}>
   <option value="">Pilih jenjang</option>{levels.map(([id,name])=><option key={id} value={id}>{name}</option>)}
  </select></label>
  <label className="field"><span>Kelas</span><select className="form-select" value={cls} required disabled={!level} onChange={e=>{setClass(e.target.value);setSubject("");setTopic("");}}>
   <option value="">Pilih kelas</option>{classes.map(([id,name])=><option key={id} value={id}>{name}</option>)}
  </select></label>
  <label className="field field-wide"><span>Mata pelajaran</span><select className="form-select" name="subjectId" required disabled={!cls} value={subject} onChange={e=>{setSubject(e.target.value);setTopic("");}}>
   <option value="">Pilih mata pelajaran</option>{available.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
  </select></label>
  <label className="field field-wide"><span>Topik (opsional)</span><select className="form-select" name="topicId" value={topic} onChange={e=>setTopic(e.target.value)} disabled={!subject}>
   <option value="">Tanpa topik</option>{topics.filter(t=>t.subjectId===subject).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
  </select></label>
  <label className="field field-wide"><span>File soal</span><input className="form-control" name="file" type="file" accept=".csv,.xlsx" required/><small className="text-slate-500">Excel (.xlsx) atau CSV UTF-8 · Maksimal 200 soal / 500 KB. Hapus atau ganti baris contoh. Template lama tetap didukung; gunakan template terbaru untuk tipe soal baru.</small></label>
  <button className="btn btn-outline-secondary w-fit" type="button" onClick={()=>void preview()} disabled={busy||!subject}>{busy?"Memeriksa…":"Validasi & preview"}</button>
  {error&&<p className="field-wide alert alert-danger" role="alert">{error}</p>}
  {rows.length>0&&<>
   <div className="field-wide min-w-0 rounded-lg border border-emerald-200 p-4" role="status"><strong>{rows.length} soal valid. Periksa sebelum mengimpor.</strong><div className="mt-3 max-h-96 overflow-auto">
    {rows.map(row=><details key={row.code} className="border-b border-slate-200 py-3 text-sm"><summary className="cursor-pointer break-words"><b>{row.code} · {questionTypeLabels[row.questionType]} · Kunci {row.correctAnswer}</b><span className="mt-1 block whitespace-pre-wrap break-words">{row.content}</span></summary><div className="mt-3 space-y-1">{row.options.map(o=><p className={o.isCorrect?"font-semibold text-emerald-800":""} key={o.label}>{o.label}. {o.content}</p>)}<p className="mt-2 whitespace-pre-wrap text-slate-600"><b>Pembahasan:</b> {row.explanation}</p></div></details>)}
   </div></div>
   <ConfirmImport count={rows.length}/>
  </>}
 </form>;
}
