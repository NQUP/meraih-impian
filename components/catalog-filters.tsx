"use client";
import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import {useState} from "react";
import Link from "next/link";
type Level={id:string;name:string};
type Class=Level&{levelId:string;label:string};
type Subject=Level&{levelId:string;classId:string|null;label:string};
type Topic=Level&{subjectId:string;label:string};
export function CatalogFilters({path,levels,classes,subjects=[],topics=[],initial,curricula=[],difficulty=[],bank=false}:{path:string;levels:Level[];classes:Class[];subjects?:Subject[];topics?:Topic[];initial:{q?:string;level?:string;class?:string;subject?:string;topic?:string;semester?:string;curriculum?:string};curricula?:string[];difficulty?:number[];bank?:boolean}){
 const initialSubject=subjects.find(s=>s.id===initial.subject||s.id===topics.find(t=>t.id===initial.topic)?.subjectId);
 const initClass=classes.find(c=>c.id===initial.class);
 const [level,setLevel]=useState(initial.level??initClass?.levelId??initialSubject?.levelId??"");
 const [cls,setClass]=useState(initial.class??initialSubject?.classId??"");
 const [subject,setSubject]=useState(initialSubject?.id??"");
 const [topic,setTopic]=useState(initial.topic??"");
 const count=[initial.level,initial.class,initial.subject,initial.topic,initial.semester,initial.curriculum,...difficulty].filter(Boolean).length;
 return <FilterForm action={path} className="dashboard-panel space-y-3">
  <div className="workspace-filter !mb-0"><label className="workspace-filter-search"><span className="form-label">{bank?"Cari paket latihan":"Cari materi"}</span><input name="q" className="form-control" defaultValue={initial.q??""} placeholder={bank?"Judul, topik atau mata pelajaran":"Contoh: pecahan, statistika"}/></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Cari</SubmitButton>{(count>0||initial.q)&&<Link href={path} className="btn btn-outline-secondary">Reset</Link>}</div></div>
  <details className="border-t pt-3"><summary className="cursor-pointer text-sm font-semibold text-teal-800"><i className="fa-solid fa-filter mx-1" aria-hidden="true"/> Filter {count>0?"("+count+" aktif)":""}</summary><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
   <label className="field"><span>Jenjang</span><select name="level" className="form-select" value={level} onChange={e=>{setLevel(e.target.value);setClass("");setSubject("");setTopic("");}}><option value="">Semua jenjang</option>{levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
   <label className="field"><span>Kelas</span><select name="class" className="form-select" value={cls} onChange={e=>{setClass(e.target.value);setSubject("");setTopic("");}}><option value="">Semua kelas</option>{classes.filter(c=>!level||c.levelId===level).map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
   {bank&&<><label className="field"><span>Mata pelajaran</span><select name="subject" className="form-select" value={subject} onChange={e=>{setSubject(e.target.value);setTopic("");}}><option value="">Semua pelajaran</option>{subjects.filter(s=>(!level||s.levelId===level)&&(!cls||s.classId===cls)).map(s=><option value={s.id} key={s.id}>{s.label}</option>)}</select></label>
   <label className="field"><span>Topik</span><select className="form-select" name="topic" value={topic} onChange={e=>setTopic(e.target.value)}><option value="">Semua topik</option>{topics.filter(t=>subject?t.subjectId===subject:subjects.some(s=>s.id===t.subjectId&&(!level||s.levelId===level)&&(!cls||s.classId===cls))).map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
   <label className="field"><span>Semester</span><select name="semester" className="form-select" defaultValue={initial.semester??""}><option value="">Semua semester</option><option value="1">Semester 1</option><option value="2">Semester 2</option></select></label>
   {curricula.length>0&&<label className="field"><span>Kurikulum</span><select name="curriculum" className="form-select" defaultValue={initial.curriculum??""}><option value="">Semua kurikulum</option>{curricula.map(c=><option key={c}>{c}</option>)}</select></label>}
   <fieldset className="sm:col-span-2 lg:col-span-3"><legend className="form-label">Tingkat kesulitan</legend><div className="flex flex-wrap gap-4 text-sm">{[[1,"Mudah"],[2,"Sedang"],[3,"Sulit"]].map(([v,l])=><label className="flex gap-2 items-center" key={v}><input className="form-check-input" type="checkbox" name="difficulty" value={v} defaultChecked={difficulty.includes(Number(v))}/>{l}</label>)}</div></fieldset></>}
  </div><SubmitButton className="btn btn-primary mt-4" pendingText="Memuat hasil…">Terapkan filter</SubmitButton></details>
 </FilterForm>;
}
