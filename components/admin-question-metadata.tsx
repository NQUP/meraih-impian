"use client";
import {useState} from "react";

type Level={id:string;name:string};
type Class=Level&{educationLevelId:string};
type Subject=Class&{classId:string|null};
type Topic=Level&{subjectId:string};
export function AdminQuestionMetadata({levels,classes,subjects,topics,initial}:{levels:Level[];classes:Class[];subjects:Subject[];topics:Topic[];initial?:{educationLevelId:string;classId:string|null;subjectId:string;topicId:string|null}}){
 const [level,setLevel]=useState(initial?.educationLevelId??"");
 const [cls,setClass]=useState(initial?.classId??"");
 const [subject,setSubject]=useState(initial?.subjectId??"");
 const [topic,setTopic]=useState(initial?.topicId??"");
 return <>
  <label className="field"><span>Jenjang</span><select className="form-select" name="educationLevelId" required value={level} onChange={e=>{setLevel(e.target.value);setClass("");setSubject("");setTopic("")}}><option value="">Pilih jenjang</option>{levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
  <label className="field"><span>Kelas</span><select className="form-select" name="classId" value={cls} onChange={e=>{setClass(e.target.value);setSubject("");setTopic("")}}><option value="">Umum</option>{classes.filter(c=>c.educationLevelId===level).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
  <label className="field"><span>Mata pelajaran</span><select className="form-select" name="subjectId" required value={subject} onChange={e=>{setSubject(e.target.value);setTopic("")}}><option value="">Pilih mata pelajaran</option>{subjects.filter(s=>s.educationLevelId===level&&(!s.classId||s.classId===cls)).map(s=><option key={s.id} value={s.id}>{s.name}{s.classId?"":" (Umum)"}</option>)}</select></label>
  <label className="field"><span>Topik (opsional)</span><select className="form-select" name="topicId" value={topic} onChange={e=>setTopic(e.target.value)}><option value="">Tanpa topik</option>{topics.filter(t=>t.subjectId===subject).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
 </>;
}
