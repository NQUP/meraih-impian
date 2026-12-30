"use client";
import {MutationForm} from "@/components/mutation-form";
import {PendingLabel,Spinner} from "@/components/loading-indicator";
import {useActionState,useRef,useState} from "react";
import Link from "next/link";
import {saveQuizAction} from "@/app/actions";
import {findPackageQuestions} from "@/app/package-editor-actions";
import {SubmitButton} from "./submit-button";
import {MathText} from "./math-text";

type Question={id:string;code:string;content:string;status:string};
type Subject={id:string;label:string};
type Topic={id:string;subjectId:string;name:string};
export type PackageDraft={id?:string;title:string;slug:string;subjectId:string;topicId:string;type:"PRACTICE"|"TRYOUT";status:"DRAFT"|"PUBLISHED";durationMinutes:string;passingScore:string;description:string;semester:string;curriculum:string;startsAt:string;endsAt:string;maxAttempts:string};
type Result=Awaited<ReturnType<typeof findPackageQuestions>>;
export function PackageEditor({teacher,subjects,topics,initial,initialRows,initialSelected}:{teacher:boolean;subjects:Subject[];topics:Topic[];initial:PackageDraft;initialRows:Result;initialSelected:Question[]}){
 const [d,setDraft]=useState(initial);
 const [slugManual,setSlugManual]=useState(Boolean(initial.id));
 const [selected,setSelected]=useState(initialSelected);
 const [query,setQuery]=useState("");
 const [appliedQuery,setAppliedQuery]=useState("");
 const [result,setResult]=useState(initialRows),[loading,setLoading]=useState(false),[searchError,setSearchError]=useState("");
 const [chosenOnly,setChosenOnly]=useState(false);
 const request=useRef(0);
 const [state,action]=useActionState(saveQuizAction,{error:""});
 function set<K extends keyof PackageDraft>(key:K,value:PackageDraft[K]){setDraft(s=>({...s,[key]:value}));}
 async function search(subject:string,topic:string,q:string,page=1){
  const rev=++request.current;
  setLoading(true);setSearchError("");
  try{const next=await findPackageQuestions(subject,topic,q,page);if(rev===request.current){setResult(next);setAppliedQuery(q);}}
  catch{if(rev===request.current)setSearchError("Gagal memuat soal. Coba lagi.");}
  finally{if(rev===request.current)setLoading(false);}
 }
 function changeFilter(subject:string,topic:string){
  if(selected.length&&!window.confirm("Mengubah pelajaran atau topik akan mengosongkan pilihan soal. Lanjutkan?"))return;
  setDraft(v=>({...v,subjectId:subject,topicId:topic}));setSelected([]);setChosenOnly(false);setQuery("");setResult({rows:[],total:0,page:1});void search(subject,topic,"");
 }
 const selectedIds=new Set(selected.map(q=>q.id));
 const invalid=selected.some(q=>q.status!=="PUBLISHED");
 const list=chosenOnly?selected:result.rows;
 function toggle(q:Question){setSelected(old=>old.some(o=>o.id===q.id)?old.filter(o=>o.id!==q.id):old.length<500?[...old,q]:old);}
 return <MutationForm action={action} className="space-y-5">
  {d.id&&<input type="hidden" name="id" value={d.id}/>}
  <section><h2 className="mb-3">Informasi paket</h2><div className="form-grid">
   <label className="field field-wide"><span>Judul paket</span><input className="form-control" name="title" required minLength={5} maxLength={160} value={d.title} onChange={e=>{const title=e.target.value;setDraft(v=>({...v,title,...(!slugManual?{slug:title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,160)}:{})}));}}/></label>
   <label className="field field-wide"><span>Alamat paket (slug URL)</span><input className="form-control" name="slug" required minLength={4} maxLength={180} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={d.slug} onChange={e=>{setSlugManual(true);set("slug",e.target.value);}}/><small className="text-slate-500">Terisi dari judul; boleh diubah agar unik.</small></label>
   <label className="field"><span>Mata pelajaran</span><select className="form-select" name="subjectId" required value={d.subjectId} onChange={e=>changeFilter(e.target.value,"")}><option value="">Pilih mata pelajaran</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
   <label className="field"><span>Topik (opsional)</span><select className="form-select" name="topicId" value={d.topicId} onChange={e=>changeFilter(d.subjectId,e.target.value)}><option value="">Semua topik</option>{topics.filter(t=>t.subjectId===d.subjectId).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
   {teacher?<input type="hidden" name="type" value="PRACTICE"/>:<label className="field"><span>Jenis paket</span><select className="form-select" name="type" value={d.type} onChange={e=>set("type",e.target.value as PackageDraft["type"])}><option value="PRACTICE">Latihan mandiri</option><option value="TRYOUT">Tryout</option></select></label>}
   <label className="field"><span>Target nilai</span><input className="form-control" type="number" min={0} max={100} name="passingScore" required value={d.passingScore} onChange={e=>set("passingScore",e.target.value)}/></label>
   <label className="field"><span>Semester</span><select className="form-select" name="semester" value={d.semester} onChange={e=>set("semester",e.target.value)}><option value="">Umum</option><option>1</option><option>2</option></select></label>
   <label className="field"><span>Kurikulum (opsional)</span><input className="form-control" name="curriculum" value={d.curriculum} onChange={e=>set("curriculum",e.target.value)} maxLength={80}/></label>
   <label className="field field-wide"><span>Deskripsi (opsional)</span><textarea className="form-control" rows={3} name="description" maxLength={1000} value={d.description} onChange={e=>set("description",e.target.value)}/></label>
  </div></section>
  {!teacher&&d.type==="TRYOUT"?<section className="border-t pt-4"><h2 className="mb-3">Jadwal tryout</h2><div className="form-grid"><label className="field"><span>Durasi (menit)</span><input className="form-control" type="number" name="durationMinutes" value={d.durationMinutes} onChange={e=>set("durationMinutes",e.target.value)} min={1} max={300} required/></label><label className="field"><span>Batas percobaan (opsional)</span><input className="form-control" type="number" name="maxAttempts" value={d.maxAttempts} onChange={e=>set("maxAttempts",e.target.value)} min={1} max={100}/></label><label className="field"><span>Mulai (WIB)</span><input className="form-control" type="datetime-local" name="startsAt" value={d.startsAt} onChange={e=>set("startsAt",e.target.value)}/></label><label className="field"><span>Berakhir (WIB)</span><input className="form-control" type="datetime-local" name="endsAt" value={d.endsAt} onChange={e=>set("endsAt",e.target.value)}/></label></div></section>:<input type="hidden" name="durationMinutes" value={d.durationMinutes}/>}
  <section className="border-t pt-4"><div className="flex flex-wrap justify-between gap-2 items-center"><h2>Pilih soal</h2><span className="text-sm font-semibold text-teal-800">{selected.length} / 500 dipilih</span></div><p className="mt-2 text-sm text-slate-500">Pilihan tetap tersimpan saat mencari atau berpindah halaman. Urutan pilihan menentukan urutan soal.</p>
   {selected.map(q=><input key={q.id} type="hidden" name="questionIds" value={q.id}/>)}
   {!d.subjectId?<p className="mt-3 alert alert-info">Pilih mata pelajaran terlebih dahulu.</p>:<>
    <div className="mt-3 flex flex-wrap items-center gap-2"><input className="form-control min-w-0 flex-1" aria-label="Cari soal paket" placeholder="Cari kode atau isi soal" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();setChosenOnly(false);void search(d.subjectId,d.topicId,query);}}}/><button type="button" className="btn btn-outline-primary" onClick={()=>{setChosenOnly(false);void search(d.subjectId,d.topicId,query)}} disabled={loading} aria-busy={loading}><PendingLabel pending={loading} pendingText="Mencari…">Cari</PendingLabel></button><button type="button" className={"btn "+(chosenOnly?"btn-primary":"btn-outline-secondary")} aria-pressed={chosenOnly} onClick={()=>setChosenOnly(v=>!v)}>Soal terpilih</button></div>
    {searchError&&<p role="alert" className="mt-2 text-sm text-rose-700">{searchError}</p>}
    {invalid&&<p className="alert alert-warning mt-3">Ada soal yang tidak lagi terbit. Lepaskan soal tersebut sebelum menyimpan.</p>}
    <div className="checkbox-list mt-3" aria-busy={loading}>{loading&&!chosenOnly?<p className="p-3 text-sm" role="status"><Spinner/> Memuat soal…</p>:list.length?list.map(q=><label key={q.id}><input className="form-check-input" type="checkbox" checked={selectedIds.has(q.id)} disabled={!selectedIds.has(q.id)&&selected.length>=500} onChange={()=>toggle(q)}/><span><strong>{q.code}</strong>{q.status!=="PUBLISHED"&&<span className="ml-2 text-rose-700">Tidak terbit</span>}<br/><MathText text={q.content}/></span></label>):<p className="p-3 text-sm text-slate-500">{chosenOnly?"Belum ada soal terpilih.":"Tidak ada soal terbit yang cocok."}</p>}</div>
    {!chosenOnly&&<div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500"><span>{result.total} soal ditemukan</span><div className="flex gap-2">{result.page>1&&<button className="btn btn-outline-secondary btn-sm" type="button" disabled={loading} onClick={()=>void search(d.subjectId,d.topicId,appliedQuery,result.page-1)}>Sebelumnya</button>}{result.page*40<result.total&&<button className="btn btn-outline-primary btn-sm" type="button" disabled={loading} onClick={()=>void search(d.subjectId,d.topicId,appliedQuery,result.page+1)}>Berikutnya</button>}</div></div>}
   </>}
  </section>
  <section className="border-t pt-4">{teacher?<><input type="hidden" name="status" value="DRAFT"/><p className="text-sm text-slate-600">Paket guru disimpan sebagai draf untuk ditinjau admin.</p></>:<label className="field max-w-sm"><span>Status publikasi</span><select className="form-select" name="status" value={d.status} onChange={e=>set("status",e.target.value as PackageDraft["status"])}><option value="DRAFT">Draf</option><option value="PUBLISHED">Terbit</option></select></label>}
   {state.error&&<p role="alert" className="alert alert-danger mt-3">{state.error}</p>}
   <div className="mt-4 flex flex-wrap gap-2"><SubmitButton disabled={!selected.length||invalid||loading}>{teacher?"Simpan draf":"Simpan paket"}</SubmitButton><Link className="btn btn-outline-secondary" href={teacher?"/guru/paket":"/admin/paket"}>Batal</Link></div>
  </section>
 </MutationForm>;
}
