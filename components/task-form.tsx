"use client";
import {ActionErrorAlert} from "@/components/action-feedback";
import {MutationForm} from "@/components/mutation-form";
import {PendingLabel} from "@/components/loading-indicator";
import {useActionState,useState,useRef} from "react";
import Link from "next/link";
import {createTask,findTaskPackages} from "@/app/guru/tugas/actions";
import {SubmitButton} from "@/components/submit-button";
export function TaskForm({groups,initialPackages,initialQuery,groupId}:{groups:{id:string;name:string;count:number}[];initialPackages:Awaited<ReturnType<typeof findTaskPackages>>;initialQuery:string;groupId:string}){
 const [state,action]=useActionState(createTask,{error:""});
 const [group,setGroup]=useState(groupId||"");const [quiz,setQuiz]=useState("");const [title,setTitle]=useState("");const [instructions,setInstructions]=useState("");const [due,setDue]=useState("");
 const [packages,setPackages]=useState(initialPackages),[query,setQuery]=useState(initialQuery),[busy,setBusy]=useState(false),[searchError,setSearchError]=useState("");
 const [chosen,setChosen]=useState<typeof packages.rows[number]|null>(null);
 const revision=useRef(0);
 const quizzes=chosen&&!packages.rows.some(r=>r.id===chosen.id)?[chosen,...packages.rows]:packages.rows;
 async function search(){const r=++revision.current;setBusy(true);setSearchError("");try{const result=await findTaskPackages(query);if(r===revision.current)setPackages(result);}catch{if(r===revision.current)setSearchError("Paket gagal dimuat. Coba lagi.");}finally{if(r===revision.current)setBusy(false);}}
 return <MutationForm action={action} className="space-y-4"><ActionErrorAlert state={state}/><label className="block"><span className="form-label">Kelas tujuan</span><select className="form-select" name="groupId" value={group} onChange={e=>setGroup(e.target.value)} required><option value="">Pilih kelas</option>{groups.map(g=><option key={g.id} value={g.id}>{g.name} ({g.count} siswa aktif)</option>)}</select></label>
 <div><label htmlFor="task-package-search" className="form-label">Cari paket latihan</label><div className="flex gap-2"><input id="task-package-search" className="form-control min-w-0" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();void search();}}} placeholder="Cari judul atau pelajaran"/><button type="button" className="btn btn-outline-primary" disabled={busy} aria-busy={busy} onClick={()=>void search()}><PendingLabel pending={busy} pendingText="Mencari…">Cari</PendingLabel></button></div><p className="mt-2 text-xs text-slate-500" aria-live="polite">{packages.total} paket ditemukan{packages.total>60?"; perjelas pencarian untuk melihat paket lainnya.":"."} Pilihan sebelumnya tetap tersimpan.</p>{searchError&&<p role="alert" className="text-sm text-danger">{searchError}</p>}</div>
 <label className="block"><span className="form-label">Paket latihan</span><select className="form-select" name="quizId" value={quiz} onChange={e=>{setQuiz(e.target.value);const selected=quizzes.find(q=>q.id===e.target.value)??null;setChosen(selected);if(!title)setTitle(selected?.title.slice(0,120)??"");}} required><option value="">Pilih paket yang sudah terbit</option>{quizzes.map(q=><option key={q.id} value={q.id}>{q.label} · {q.title} ({q.count} soal)</option>)}</select></label>
 <label className="block"><span className="form-label">Judul tugas</span><input className="form-control" name="title" value={title} onChange={e=>setTitle(e.target.value)} required minLength={3} maxLength={120}/></label>
 <label className="block"><span className="form-label">Instruksi (opsional)</span><textarea className="form-control" name="instructions" value={instructions} onChange={e=>setInstructions(e.target.value)} maxLength={500} rows={3}/></label>
 <label className="block"><span className="form-label">Tenggat pengumpulan (WIB)</span><input className="form-control" name="dueAt" type="datetime-local" value={due} onChange={e=>setDue(e.target.value)} required/></label>
 <p className="text-sm text-slate-600">Satu percobaan per siswa. Jawaban tersimpan otomatis dan dinilai saat siswa selesai atau tenggat berakhir.</p>
 {state.error&&<p role="alert" className="alert alert-danger">{state.error}</p>}
 <div className="flex flex-wrap gap-2"><SubmitButton disabled={!groups.length||!quizzes.length} pendingText="Mengirim tugas…">Kirim tugas</SubmitButton><Link href="/guru/tugas" className="btn btn-outline-secondary">Batal</Link></div></MutationForm>;
}
