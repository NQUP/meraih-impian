"use client";
import {createSubmissionGate} from "@/lib/submission-gate";
import {PendingLabel} from "@/components/loading-indicator";
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {runQuestionBulk,selectFilteredQuestions} from "@/app/question-bulk-actions";
import {bulkReturnPath,MAX_BULK_QUESTIONS,mergeVisibleVersions,type BulkAction,type BulkEntry,type BulkFilter,type BulkScope} from "@/lib/question-bulk";

const SelectionContext=createContext<{selected:Map<string,string>;disabled:boolean;toggle:(id:string,checked:boolean)=>void}|null>(null);
const labels:Record<BulkAction,string>={publish:"Terbitkan",revision:"Kembalikan untuk revisi",submit:"Ajukan review",delete:"Hapus draf"};
const descriptions:Record<BulkAction,string>={
 publish:"Soal yang dipilih akan diterbitkan dan dapat digunakan untuk menyusun latihan.",
 revision:"Soal dikembalikan menjadi draf dengan catatan yang sama untuk seluruh pilihan.",
 submit:"Soal akan masuk antrean review admin. Soal belum dapat digunakan siswa sebelum disetujui.",
 delete:"Draf yang dipilih akan dihapus permanen. Draf yang terhubung dengan paket atau riwayat akan dilewati.",
};
export function BulkQuestionCheckbox({id,code}:{id:string;code:string}){
 const selection=useContext(SelectionContext);
 return <input className="form-check-input m-0 shrink-0" type="checkbox" aria-label={"Pilih soal "+code} checked={selection?.selected.has(id)??false} disabled={!selection||selection.disabled} onChange={e=>selection?.toggle(id,e.target.checked)}/>;
}

export function QuestionBulkSelection({scope,filter,rows,total,children}:{scope:BulkScope;filter:BulkFilter;rows:BulkEntry[];total:number;children:ReactNode}){
 const router=useRouter();
 const [selected,setSelected]=useState<Map<string,string>>(()=>new Map());
 const [busy,setBusy]=useState(false);
 const [processing,setProcessing]=useState(false);
 const operationGate=useRef(createSubmissionGate());
 const [error,setError]=useState("");
 const [confirm,setConfirm]=useState<BulkAction|null>(null);
 const [note,setNote]=useState("");
 const check=useRef<HTMLInputElement>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const rowVersions=new Map(rows);
 const count=selected.size;
 const pageCount=rows.filter(([id])=>selected.has(id)).length;
 const allPage=rows.length>0&&pageCount===rows.length;
 const disabled=busy||processing;
 useEffect(()=>{if(check.current)check.current.indeterminate=pageCount>0&&!allPage;},[pageCount,allPage]);
 useEffect(()=>{if(confirm&&!dialog.current?.open)dialog.current?.showModal();},[confirm]);
 function toggle(id:string,checked:boolean){
  const version=rowVersions.get(id);if(!version||disabled)return;
  setSelected(old=>{const next=new Map(old);if(checked)next.set(id,version);else next.delete(id);return next;});
 }
 function togglePage(checked:boolean){
  setSelected(old=>{const next=new Map(old);for(const [id,version] of rows){if(checked){if(!next.has(id))next.set(id,version);}else next.delete(id);}return next;});
 }
 async function selectAll(){
  if(!operationGate.current.acquire())return;
  setBusy(true);setError("");
  try{
   const result=await selectFilteredQuestions(scope,filter);
   if(!result.ok){setError(result.error);return;}
   const versions=mergeVisibleVersions(result.entries,rows);
   // Keep any deliberately selected older version, not silently overwrite it.
   setSelected(new Map(versions.map(([id,version])=>[id,selected.get(id)??version])));
   if(!versions.length)setError("Tidak ada soal yang masih memenuhi filter. Muat ulang daftar.");
  }catch{setError("Daftar soal gagal dimuat. Coba lagi.");}finally{operationGate.current.release();setBusy(false);}
 }
 function open(action:BulkAction){setError("");setNote("");setConfirm(action);}
 function close(){if(processing)return;dialog.current?.close();setConfirm(null);}
 async function execute(){
  if(!confirm||!count||processing)return;
  if(confirm==="revision"&&note.trim().length<5){setError("Isi catatan revisi minimal 5 karakter.");return;}
  if(!operationGate.current.acquire())return;
  setProcessing(true);setError("");
  try{
   const result=await runQuestionBulk({scope,filter,action:confirm,entries:[...selected.entries()],note});
   if(!result.ok){setError(result.error);return;}
   const verb=confirm==="publish"?"diterbitkan":confirm==="revision"?"dikembalikan untuk revisi":confirm==="submit"?"diajukan untuk review":"dihapus";
   const message=result.changed+" soal "+verb+"."+(result.skipped?" "+result.skipped+" soal dilewati karena versi, status, akses, atau relasi sudah berubah.":"");
   setSelected(new Map());dialog.current?.close();setConfirm(null);setNote("");
   router.replace(bulkReturnPath(scope,filter,message),{scroll:true});
  }catch{setError("Terjadi kesalahan saat memproses. Muat ulang daftar untuk memeriksa hasil.");}finally{operationGate.current.release();setProcessing(false);}
 }
 return <SelectionContext.Provider value={{selected,disabled,toggle}}>
  {total>0&&<div className="mb-4 rounded-lg border border-slate-200 bg-white p-3 space-y-2">
   <div className="flex flex-wrap items-center justify-between gap-3">
    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input ref={check} type="checkbox" className="form-check-input m-0" checked={allPage} disabled={!rows.length||disabled} onChange={e=>togglePage(e.target.checked)}/>Pilih semua di halaman ini ({rows.length})</label>
    <p className="text-sm font-semibold text-teal-800" aria-live="polite">{count.toLocaleString("id-ID")} soal dipilih</p>
   </div>
   <div className="flex flex-wrap items-center gap-2">
    {total>rows.length&&<button type="button" className="btn btn-outline-primary btn-sm" disabled={disabled||total>MAX_BULK_QUESTIONS||count===total} onClick={()=>void selectAll()} aria-busy={busy}><PendingLabel pending={busy} pendingText="Memuat pilihan…">{`Pilih semua ${total.toLocaleString("id-ID")} sesuai filter`}</PendingLabel></button>}
    {count>0&&<button type="button" className="btn btn-outline-secondary btn-sm" disabled={disabled} onClick={()=>{setSelected(new Map());setError("");}}>Batalkan pilihan</button>}
   </div>
   {total>MAX_BULK_QUESTIONS&&<p className="text-xs text-slate-500">Persempit filter hingga maksimal 5.000 soal untuk memilih seluruh hasil.</p>}
   {count>pageCount&&<p className="text-xs text-slate-500">{count-pageCount} pilihan berasal dari halaman lain. Pastikan semua sudah diperiksa.</p>}
   {scope==="teacher"&&<p className="text-xs text-slate-500">Hanya soal berstatus draf milikmu yang dapat diproses.</p>}
   <div className="flex flex-wrap gap-2">
    {scope==="admin"?<><button type="button" className="btn btn-primary btn-sm" disabled={!count||disabled} onClick={()=>open("publish")}>Terbitkan soal terpilih</button><button type="button" className="btn btn-outline-secondary btn-sm" disabled={!count||disabled} onClick={()=>open("revision")}>Kembalikan untuk revisi</button></>:<><button type="button" className="btn btn-primary btn-sm" disabled={!count||disabled} onClick={()=>open("submit")}>Ajukan review</button><button type="button" className="btn btn-outline-danger btn-sm" disabled={!count||disabled} onClick={()=>open("delete")}>Hapus draf</button></>}
   </div>
   {!confirm&&error&&<p className="alert alert-danger mb-0" role="alert">{error}</p>}
  </div>}
  {children}
  <dialog ref={dialog} aria-labelledby="bulk-confirm-title" className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-slate-900/50" onCancel={e=>{if(processing)e.preventDefault();else{setConfirm(null);setError("");}}} onClose={()=>setConfirm(null)}>
   {confirm&&<><h2 id="bulk-confirm-title" className="text-xl font-bold">{labels[confirm]} {count.toLocaleString("id-ID")} soal?</h2>
    <p className="mt-3 text-sm text-slate-600">{descriptions[confirm]}</p>
    {count>pageCount&&<p className="alert alert-warning text-sm mt-3">Termasuk {count-pageCount} soal di luar halaman ini.</p>}
    {confirm==="publish"&&<p className="mt-3 text-sm font-semibold">Dengan melanjutkan, kamu menyatakan seluruh soal terpilih sudah diperiksa.</p>}
    {confirm==="revision"&&<label className="block mt-3"><span className="form-label">Catatan revisi</span><textarea className="form-control" rows={3} minLength={5} maxLength={500} required value={note} onChange={e=>setNote(e.target.value)} disabled={processing}/></label>}
    {error&&<p role="alert" className="alert alert-danger mt-3 mb-0">{error}</p>}
    <div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" className="btn btn-outline-secondary" disabled={processing} onClick={close} autoFocus>Batal</button><button type="button" className={`btn ${confirm==="delete"?"btn-danger":"btn-primary"}`} disabled={processing||(confirm==="revision"&&note.trim().length<5)} onClick={()=>void execute()} aria-busy={processing}><PendingLabel pending={processing}>{labels[confirm]}</PendingLabel></button></div>
   </>}
  </dialog>
 </SelectionContext.Provider>;
}
