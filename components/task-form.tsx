"use client";
import {useActionState,useState} from "react";
import Link from "next/link";
import {createTask} from "@/app/guru/tugas/actions";
import {SubmitButton} from "@/components/submit-button";
export function TaskForm({groups,quizzes,groupId}:{groups:{id:string;name:string;count:number}[];quizzes:{id:string;title:string;label:string;count:number}[];groupId:string}){
 const [state,action]=useActionState(createTask,{error:""});
 const [group,setGroup]=useState(groupId||"");const [quiz,setQuiz]=useState("");const [title,setTitle]=useState("");const [instructions,setInstructions]=useState("");const [due,setDue]=useState("");
 return <form action={action} className="space-y-4"><label className="block"><span className="form-label">Kelas tujuan</span><select className="form-select" name="groupId" value={group} onChange={e=>setGroup(e.target.value)} required><option value="">Pilih kelas</option>{groups.map(g=><option key={g.id} value={g.id}>{g.name} ({g.count} siswa aktif)</option>)}</select></label>
 <label className="block"><span className="form-label">Paket latihan</span><select className="form-select" name="quizId" value={quiz} onChange={e=>{setQuiz(e.target.value);if(!title)setTitle(quizzes.find(q=>q.id===e.target.value)?.title.slice(0,120)??"");}} required><option value="">Pilih paket yang sudah terbit</option>{quizzes.map(q=><option key={q.id} value={q.id}>{q.label} · {q.title} ({q.count} soal)</option>)}</select></label>
 <label className="block"><span className="form-label">Judul tugas</span><input className="form-control" name="title" value={title} onChange={e=>setTitle(e.target.value)} required minLength={3} maxLength={120}/></label>
 <label className="block"><span className="form-label">Instruksi (opsional)</span><textarea className="form-control" name="instructions" value={instructions} onChange={e=>setInstructions(e.target.value)} maxLength={500} rows={3}/></label>
 <label className="block"><span className="form-label">Tenggat pengumpulan (WIB)</span><input className="form-control" name="dueAt" type="datetime-local" value={due} onChange={e=>setDue(e.target.value)} required/></label>
 <p className="text-sm text-slate-600">Satu percobaan per siswa. Jawaban tersimpan otomatis dan dinilai saat siswa selesai atau tenggat berakhir.</p>
 {state.error&&<p role="alert" className="alert alert-danger">{state.error}</p>}
 <div className="flex flex-wrap gap-2"><SubmitButton disabled={!groups.length||!quizzes.length} pendingText="Mengirim tugas…">Kirim tugas</SubmitButton><Link href="/guru/tugas" className="btn btn-outline-secondary">Batal</Link></div></form>;
}
