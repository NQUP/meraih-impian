"use client";
import {MathText} from "./math-text";
import {createSubmissionGate} from "@/lib/submission-gate";
import {MutationForm} from "@/components/mutation-form";
import {PendingLabel} from "@/components/loading-indicator";

import {questionTypeLabels,type QuestionType} from "@/lib/question-types";
import { useRef, useState } from "react";
import {SubmitButton} from "@/components/submit-button";

type Subject = {id:string;name:string;levelId:string;levelName:string;classId:string|null;className:string|null};
type Topic = {id:string;name:string;subjectId:string};
type Row = {code:string;content:string;correctAnswer:string;questionType:QuestionType;difficulty:number;options:{label:string;content:string;isCorrect:boolean}[];explanation:string};
const general="GENERAL";

function ConfirmImport({ count }: {count:number}){
 return <SubmitButton pendingText="Mengimpor…">Konfirmasi impor {count} soal</SubmitButton>;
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
 const form=useRef<HTMLFormElement>(null),revision=useRef(0),previewGate=useRef(createSubmissionGate());
 const levels=[...new Map(subjects.map(s=>[s.levelId,s.levelName])).entries()];
 const classes=[...new Map(subjects.filter(s=>s.levelId===level).map(s=>[s.classId??general,s.className??"Umum"])).entries()];
 const available=subjects.filter(s=>s.levelId===level&&(s.classId??general)===cls);

 function changed(){revision.current++;setRows([]);setError("");}
 async function preview(){
  if(!form.current?.reportValidity()||!previewGate.current.acquire())return;
  const rev=revision.current;setRows([]);setError("");setBusy(true);
  try{
   const res=await fetch(previewUrl,{method:"POST",body:new FormData(form.current)});
   const data=await res.json();
   if(rev!==revision.current)return;
   if(!res.ok)throw new Error(data.error??"Validasi gagal.");
   setRows(data.rows);
  }catch(e){
   if(rev===revision.current)setError(e instanceof Error?e.message:"Validasi gagal.");
  }finally{previewGate.current.release();setBusy(false);}
 }
 if(!subjects.length)return <p className="alert alert-info">Mata pelajaran belum tersedia. Hubungi admin untuk menambahkan data master atau penugasan.</p>;
 return <MutationForm ref={form} action={action} className="form-grid question-import-form" onChange={changed} onSubmit={e=>{if(!rows.length||busy)e.preventDefault();}}>
  <div className="field"><label htmlFor="import-level">Jenjang</label><select id="import-level" className="form-select" value={level} required onChange={e=>{setLevel(e.target.value);setClass("");setSubject("");setTopic("");}}>
   <option value="">Pilih jenjang</option>{levels.map(([id,name])=><option key={id} value={id}>{name}</option>)}
  </select></div>
  <div className="field"><label htmlFor="import-class">Kelas</label><select id="import-class" className="form-select" value={cls} required disabled={!level} onChange={e=>{setClass(e.target.value);setSubject("");setTopic("");}}>
   <option value="">Pilih kelas</option>{classes.map(([id,name])=><option key={id} value={id}>{name}</option>)}
  </select></div>
  <div className="field field-wide"><label htmlFor="import-subject">Mata pelajaran</label><select id="import-subject" className="form-select" name="subjectId" required disabled={!cls} value={subject} onChange={e=>{setSubject(e.target.value);setTopic("");}}>
   <option value="">Pilih mata pelajaran</option>{available.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
  </select></div>
  <div className="field field-wide"><label htmlFor="import-topic">Topik (opsional)</label><select id="import-topic" className="form-select" name="topicId" value={topic} onChange={e=>setTopic(e.target.value)} disabled={!subject}>
   <option value="">Tanpa topik</option>{topics.filter(t=>t.subjectId===subject).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
  </select></div>
  <div className="field field-wide"><label htmlFor="import-status">Status setelah impor</label><select id="import-status" name="status" className="form-select"><option value="DRAFT">Simpan sebagai draf</option><option value="PUBLISHED">Terbitkan langsung</option></select></div>
  <div className="field field-wide question-import-file"><label htmlFor="import-file">File soal</label><input id="import-file" className="form-control" name="file" type="file" accept=".csv,.xlsx" required aria-describedby="question-import-file-help"/><small id="question-import-file-help" className="text-slate-500">Excel (.xlsx) atau CSV UTF-8 · Maksimal 200 soal / 500 KB.<br/>Hapus atau ganti baris contoh sebelum mengunggah file.</small></div>
  <div className="field-wide question-import-actions">
   <button className={`btn ${rows.length?"btn-outline-secondary":"btn-primary"}`} type="button" onClick={()=>void preview()} disabled={busy||!subject} aria-busy={busy}><PendingLabel pending={busy} pendingText="Memeriksa file…"><i className="fa-solid fa-file-circle-check me-1" aria-hidden="true"/> {rows.length?"Validasi ulang":"Validasi & pratinjau"}</PendingLabel></button>
  </div>
  {error&&<p className="field-wide alert alert-danger" role="alert">{error}</p>}
  {rows.length>0&&<>
   <div className="field-wide min-w-0 rounded-lg border border-emerald-200 p-4"><p role="status" className="text-sm font-semibold text-emerald-800"><i className="fa-solid fa-circle-check mr-2" aria-hidden="true"/>{rows.length} soal valid. Periksa sebelum mengimpor.</p><div className="mt-3 max-h-96 overflow-auto">
    {rows.map(row=><details key={row.code} className="border-b border-slate-200 py-3 text-sm"><summary className="cursor-pointer break-words"><b>{row.code} · {questionTypeLabels[row.questionType]} · Kunci {row.correctAnswer}</b><span className="mt-1 block whitespace-pre-wrap break-words"><MathText text={row.content}/></span></summary><div className="mt-3 space-y-1">{row.options.map(o=><p className={o.isCorrect?"font-semibold text-emerald-800":""} key={o.label}>{o.label}. <MathText text={o.content}/></p>)}<p className="mt-2 whitespace-pre-wrap text-slate-600"><b>Pembahasan:</b> <MathText text={row.explanation}/></p></div></details>)}
   </div></div>
   <div className="field-wide question-import-actions"><ConfirmImport count={rows.length}/></div>
  </>}
 </MutationForm>;
}
