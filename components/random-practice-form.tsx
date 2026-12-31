"use client";
import {MutationForm} from "@/components/mutation-form";
import {useState} from "react";
import {generatePractice} from "@/app/latihan/acak/actions";
import {SubmitButton} from "@/components/submit-button";
type Subject={id:string;name:string;level:string;className:string};
type Bucket={subjectId:string;topicId:string|null;difficulty:number;semester:number|null;curriculum:string|null;count:number};
export function RandomPracticeForm({subjects,topics,buckets,initialSubject,initialTopic,diagnostic=false}:{subjects:Subject[];topics:{id:string;name:string;subjectId:string}[];buckets:Bucket[];initialSubject?:string;initialTopic?:string;diagnostic?:boolean}){
 const initial=subjects.find(s=>s.id===initialSubject);
 const [level,setLevel]=useState(initial?.level??""),[cls,setCls]=useState(initial?.className??""),[subject,setSubject]=useState(initial?.id??"");
 const [topic,setTopic]=useState(topics.find(t=>t.id===initialTopic&&t.subjectId===initial?.id)?.id??""),[difficulty,setDifficulty]=useState(""),[semester,setSemester]=useState(""),[curriculum,setCurriculum]=useState(""),[requested,setRequested]=useState(10);
 const forSubject=buckets.filter(b=>b.subjectId===subject);
 const curricula=[...new Set(forSubject.flatMap(b=>b.curriculum?[b.curriculum]:[]))].sort();
 const available=forSubject.filter(b=>(!topic||b.topicId===topic)&&(!difficulty||b.difficulty===Number(difficulty))&&(!semester||b.semester===Number(semester))&&(!curriculum||b.curriculum===curriculum)).reduce((sum,b)=>sum+b.count,0);
 const count=Math.min(requested,available,30);
 function resetSubject(value:string){setSubject(value);setTopic("");setCurriculum("");}
 const levels=[...new Set(subjects.map(s=>s.level))];
 const classes=[...new Set(subjects.filter(s=>s.level===level).map(s=>s.className))];
 return <MutationForm action={generatePractice} className="space-y-4"><input type="hidden" name="mode" value={diagnostic?"diagnostic":"random"}/>
 <div className="grid gap-3 sm:grid-cols-2">
 <label><span className="form-label">Jenjang</span><select className="form-select" name="level" aria-label="Jenjang" required value={level} onChange={e=>{setLevel(e.target.value);setCls("");resetSubject("");}}><option value="">Pilih jenjang</option>{levels.map(v=><option key={v}>{v}</option>)}</select></label>
 <label><span className="form-label">Kelas</span><select className="form-select" name="class" aria-label="Kelas" required disabled={!level} value={cls} onChange={e=>{setCls(e.target.value);resetSubject("");}}><option value="">Pilih kelas</option>{classes.map(v=><option key={v}>{v}</option>)}</select></label>
 <label><span className="form-label">Mata pelajaran</span><select className="form-select" name="subjectId" aria-label="Mata pelajaran" required disabled={!cls} value={subject} onChange={e=>resetSubject(e.target.value)}><option value="">Pilih mata pelajaran</option>{subjects.filter(s=>s.level===level&&s.className===cls).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 <label><span className="form-label">Topik</span><select className="form-select" name="topicId" aria-label="Topik" value={topic} onChange={e=>setTopic(e.target.value)}><option value="">Semua topik</option>{topics.filter(t=>t.subjectId===subject).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
 <label><span className="form-label">Kesulitan</span><select className="form-select" name="difficulty" value={difficulty} onChange={e=>setDifficulty(e.target.value)}><option value="">Campuran</option><option value="1">Mudah</option><option value="2">Sedang</option><option value="3">Sulit</option></select></label>
 <label><span className="form-label">Semester</span><select className="form-select" name="semester" value={semester} onChange={e=>setSemester(e.target.value)}><option value="">Semua semester</option><option value="1">1</option><option value="2">2</option></select></label>
 {curricula.length>0&&<label><span className="form-label">Kurikulum</span><select className="form-select" name="curriculum" value={curriculum} onChange={e=>setCurriculum(e.target.value)}><option value="">Semua kurikulum</option>{curricula.map(c=><option key={c}>{c}</option>)}</select></label>}
 <label><span className="form-label">Jumlah soal</span><select className="form-select" name="count" aria-label="Jumlah soal" disabled={!count} value={count} onChange={e=>setRequested(Number(e.target.value))}>{!count&&<option value={0}>Belum tersedia</option>}{[...new Set([1,3,5,10,15,20,30,count,Math.min(30,available)])].filter(n=>n>0&&n<=Math.min(available,30)).sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n} soal</option>)}</select></label>
 </div>{subject&&<p className="text-sm text-slate-600" role="status">{available?available+" soal tersedia sesuai pilihan.":"Belum ada soal yang cocok. Coba ubah filter."}</p>}<SubmitButton disabled={!count}>{diagnostic?"Mulai tes diagnostik":"Mulai latihan acak"}</SubmitButton>
 </MutationForm>;
}
