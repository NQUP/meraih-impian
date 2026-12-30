"use client";
import {centerAlert,errorAlert} from "@/lib/alerts";
import {createSubmissionGate} from "@/lib/submission-gate";
import {PendingLabel} from "@/components/loading-indicator";
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {runQuestionBulk,selectFilteredQuestions} from "@/app/question-bulk-actions";
import {bulkReturnPath,MAX_BULK_QUESTIONS,mergeVisibleVersions,type BulkAction,type BulkEntry,type BulkFilter,type BulkScope} from "@/lib/question-bulk";

const SelectionContext=createContext<{selected:Map<string,string>;disabled:boolean;toggle:(id:string,checked:boolean)=>void}|null>(null);
const labels:Record<BulkAction,string>={publish:"Terbitkan",revision:"Kembalikan untuk revisi",submit:"Terbitkan",delete:"Hapus draf"};
const descriptions:Record<BulkAction,string>={
 publish:"Soal yang dipilih akan diterbitkan dan dapat digunakan untuk menyusun latihan.",
 revision:"Soal dikembalikan menjadi draf dengan catatan yang sama untuk seluruh pilihan.",
 submit:"Soal yang dipilih akan langsung diterbitkan.",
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
 const check=useRef<HTMLInputElement>(null);
 const rowVersions=new Map(rows);
 const count=selected.size;
 const pageCount=rows.filter(([id])=>selected.has(id)).length;
 const allPage=rows.length>0&&pageCount===rows.length;
 const disabled=busy||processing;
 useEffect(()=>{if(check.current)check.current.indeterminate=pageCount>0&&!allPage;},[pageCount,allPage]);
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
 async function open(action:BulkAction){
  if(!count||!operationGate.current.acquire())return;
  setProcessing(true);setError("");
  try{
   const result=await centerAlert({
    title:labels[action]+" "+count.toLocaleString("id-ID")+" soal?",
    text:descriptions[action]+(count>pageCount?" Termasuk "+(count-pageCount)+" soal di luar halaman ini.":""),
    icon:"warning",showCancelButton:true,confirmButtonText:labels[action],focusCancel:true,
    ...(action==="revision"?{input:"textarea" as const,inputLabel:"Catatan revisi",inputAttributes:{maxlength:"500"},inputValidator:(value:string)=>value.trim().length<5?"Isi catatan minimal 5 karakter.":undefined}:{}),
    customClass:{confirmButton:"btn "+(action==="delete"?"btn-danger":"btn-primary")+" mx-1",cancelButton:"btn btn-outline-secondary mx-1"}
   });
   if(!result.isConfirmed)return;
   const saved=await runQuestionBulk({scope,filter,action,entries:[...selected.entries()],note:action==="revision"?String(result.value):undefined});
   if(!saved.ok){setError(saved.error);void errorAlert(saved.error);return;}
   const verb=action==="publish"||action==="submit"?"diterbitkan":action==="revision"?"dikembalikan untuk revisi":"dihapus";
   const message=saved.changed+" soal "+verb+"."+(saved.skipped?" "+saved.skipped+" soal dilewati karena versi, status, akses, atau relasi sudah berubah.":"");
   setSelected(new Map());
   if(saved.changed)router.replace(bulkReturnPath(scope,filter,message),{scroll:true});
   else{void errorAlert(message);router.refresh();}
  }catch{const message="Terjadi kesalahan saat memproses. Muat ulang daftar untuk memeriksa hasil.";setError(message);void errorAlert(message);}finally{operationGate.current.release();setProcessing(false);}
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
    {scope==="admin"?<><button type="button" className="btn btn-primary btn-sm" disabled={!count||disabled||(filter.status||"PUBLISHED")==="PUBLISHED"} onClick={()=>open("publish")}>Terbitkan soal terpilih</button><button type="button" className="btn btn-outline-secondary btn-sm" disabled={!count||disabled||filter.status==="DRAFT"} onClick={()=>open("revision")}>Kembalikan untuk revisi</button></>:<><button type="button" className="btn btn-primary btn-sm" disabled={!count||disabled} onClick={()=>open("publish")}>Terbitkan soal terpilih</button><button type="button" className="btn btn-outline-danger btn-sm" disabled={!count||disabled} onClick={()=>open("delete")}>Hapus draf</button></>}
   </div>
   {error&&<p className="alert alert-danger mb-0" role="alert">{error}</p>}
  </div>}
  {children}
 </SelectionContext.Provider>;
}
