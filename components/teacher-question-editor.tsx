"use client";
import {ActionErrorAlert} from "@/components/action-feedback";
import {MutationForm} from "@/components/mutation-form";
import { QuestionAnswerFields } from "@/components/question-answer-fields";
import type { QuestionType } from "@/lib/question-types";
import Link from "next/link";
import {useActionState,useRef,useState} from "react";
import {saveTeacherQuestion} from "@/app/guru/soal/actions";
import {SubmitButton} from "@/components/submit-button";
import {MathText} from "@/components/math-text";
type Master={levels:{id:string;name:string}[];classes:{id:string;name:string;educationLevelId:string}[];subjects:{id:string;name:string;educationLevelId:string;classId:string|null}[];topics:{id:string;name:string;subjectId:string}[]};
export type QuestionDraft={id?:string;version?:string;reviewNote?:string|null;imageUrl?:string|null;code:string;educationLevelId:string;classId:string;subjectId:string;topicId:string;difficulty:string;semester:string;curriculum:string;content:string;optionA:string;optionB:string;optionC:string;optionD:string;optionE:string;questionType:QuestionType;correctAnswer:string;explanation:string;status:string};
export function TeacherQuestionEditor({master,initial}:{master:Master;initial:QuestionDraft}){
 const [state,action]=useActionState(saveTeacherQuestion,{error:""});
 const [d,setD]=useState(initial);const [remove,setRemove]=useState(false);const [preview,setPreview]=useState(false);
 const textRef=useRef<HTMLTextAreaElement>(null);
 const {levels,classes,subjects,topics}=master;
 const availableClasses=classes.filter(c=>c.educationLevelId===d.educationLevelId);
 const availableSubjects=subjects.filter(s=>s.educationLevelId===d.educationLevelId&&(!s.classId||s.classId===d.classId));
 const availableTopics=topics.filter(t=>t.subjectId===d.subjectId);
 function set(key:keyof QuestionDraft,value:string){setD(old=>({...old,[key]:value}));}
 function insert(value:string){const field=textRef.current;if(!field)return;const start=field.selectionStart,end=field.selectionEnd;set("content",d.content.slice(0,start)+value+d.content.slice(end));requestAnimationFrame(()=>{field.focus();field.setSelectionRange(start+value.length,start+value.length);});}
 return <MutationForm action={action} className="space-y-5"><ActionErrorAlert state={state}/>{d.id&&<><input type="hidden" name="id" value={d.id}/><input type="hidden" name="version" value={d.version}/></>}
 {d.reviewNote&&<p className="alert alert-warning">Catatan admin: {d.reviewNote}</p>}
 <section><h2 className="text-lg font-semibold mb-3">Identitas soal</h2><div className="grid gap-3 sm:grid-cols-2">
 {d.code&&<div><span className="form-label">Kode soal</span><p className="font-semibold">{d.code}</p></div>}
 <label><span className="form-label">Kesulitan</span><select name="difficulty" className="form-select" value={d.difficulty} onChange={e=>set("difficulty",e.target.value)}><option value="1">Mudah</option><option value="2">Sedang</option><option value="3">Sulit</option></select></label>
 <label><span className="form-label">Jenjang</span><select name="educationLevelId" className="form-select" required value={d.educationLevelId} onChange={e=>setD(v=>({...v,educationLevelId:e.target.value,classId:"",subjectId:"",topicId:""}))}><option value="">Pilih jenjang</option>{levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
 <label><span className="form-label">Kelas</span><select name="classId" className="form-select" value={d.classId} onChange={e=>setD(v=>({...v,classId:e.target.value,subjectId:"",topicId:""}))}><option value="">Umum / semua kelas</option>{availableClasses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label><span className="form-label">Mata pelajaran</span><select name="subjectId" className="form-select" value={d.subjectId} required onChange={e=>setD(v=>({...v,subjectId:e.target.value,topicId:""}))}><option value="">Pilih pelajaran</option>{availableSubjects.map(s=><option key={s.id} value={s.id}>{s.name}{s.classId?"":" (Umum)"}</option>)}</select></label>
 <label><span className="form-label">Topik (opsional)</span><select className="form-select" name="topicId" value={d.topicId} onChange={e=>set("topicId",e.target.value)}><option value="">Tanpa topik</option>{availableTopics.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
 <label><span className="form-label">Semester</span><select className="form-select" name="semester" value={d.semester} onChange={e=>set("semester",e.target.value)}><option value="">Umum</option><option>1</option><option>2</option></select></label><label><span className="form-label">Kurikulum (opsional)</span><input className="form-control" name="curriculum" value={d.curriculum} onChange={e=>set("curriculum",e.target.value)} maxLength={80}/></label>
 </div></section>
 <section className="border-t pt-4"><h2 className="text-lg font-semibold mb-3">Pertanyaan</h2><div className="flex flex-wrap gap-2 mb-2" aria-label="Sisipkan rumus">{[["Pecahan",String.raw`\(\frac{1}{2}\)`],["Pangkat",String.raw`\(x^2\)`],["Akar",String.raw`\(\sqrt{x}\)`]].map(([label,value])=><button key={label} type="button" className="btn btn-outline-secondary btn-sm" onClick={()=>insert(value)}>{label}</button>)}<button type="button" className="btn btn-outline-primary btn-sm" onClick={()=>setPreview(v=>!v)}>{preview?"Tutup preview":"Preview soal"}</button></div>
 <textarea aria-label="Isi pertanyaan" ref={textRef} className="form-control" name="content" value={d.content} onChange={e=>set("content",e.target.value)} minLength={10} maxLength={10000} rows={5} required/>
 {preview&&<div className="mt-3 rounded-lg border p-4 whitespace-pre-wrap break-words"><MathText text={d.content}/></div>}
 <label className="block mt-3"><span className="form-label">Gambar (opsional)</span><input className="form-control" name="image" type="file" accept="image/png,image/jpeg,image/webp"/><small className="text-slate-500">PNG, JPEG, WebP · maksimal 500 KB.</small></label>
 {d.imageUrl&&<div className="mt-3 flex flex-wrap items-center gap-3"><img src={d.imageUrl} alt="Gambar soal saat ini" className="max-h-32 max-w-full object-contain" referrerPolicy="no-referrer"/><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removeImage" value="1" checked={remove} onChange={e=>setRemove(e.target.checked)} className="form-check-input"/> Hapus gambar lama</label></div>}
 </section>
 <section className="border-t pt-4"><h2 className="text-lg font-semibold mb-3">Jawaban</h2><QuestionAnswerFields initialType={initial.questionType} initialKey={initial.correctAnswer} initialOptions={[{label:"A",content:initial.optionA},{label:"B",content:initial.optionB},{label:"C",content:initial.optionC},{label:"D",content:initial.optionD},{label:"E",content:initial.optionE}]}/><label className="block mt-3"><span className="form-label">Pembahasan</span><textarea rows={4} name="explanation" className="form-control" required value={d.explanation} minLength={3} maxLength={12000} onChange={e=>set("explanation",e.target.value)}/></label></section>
 <section className="border-t pt-4"><label className="block max-w-sm"><span className="form-label">Simpan sebagai</span><select className="form-select" name="status" value={d.status} onChange={e=>set("status",e.target.value)}><option value="DRAFT">Draf pribadi</option><option value="PUBLISHED">Terbitkan</option></select></label>{initial.status==="PUBLISHED"&&d.status==="DRAFT"&&<p className="alert alert-warning mt-3">Paket yang memakai soal ini tidak dapat dimulai sampai soal diterbitkan kembali. Riwayat siswa tetap tersimpan.</p>}{state.error&&<p role="alert" className="alert alert-danger mt-3">{state.error} Jika memakai gambar baru, pilih kembali filenya.</p>}<div className="mt-4 flex flex-wrap gap-2"><SubmitButton>{d.status==="DRAFT"?"Simpan draf":"Simpan & terbitkan"}</SubmitButton><Link className="btn btn-outline-secondary" href="/guru/soal">Batal</Link></div></section>
 </MutationForm>;
}
