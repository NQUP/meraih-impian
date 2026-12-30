"use client";
import {ActionErrorAlert} from "@/components/action-feedback";
import {MutationForm} from "@/components/mutation-form";
import {useActionState,useState} from "react";
import Link from "next/link";
import {submitBulkPackages} from "@/app/admin/paket/massal/actions";
import type {BulkPackageOptions} from "@/lib/bulk-packages";
import {DashboardPanel,DashboardEmpty} from "./dashboard-ui";
import {SubmitButton} from "./submit-button";

type Row={key:string;kind:"new"|"draft";title:string;label:string;count:number;codes:string[];quizId?:string};
export function BulkPackageForm({options,total,rows}:{options:BulkPackageOptions;total:number;rows:Row[]}){
 const [state,action,pending]=useActionState(submitBulkPackages,{error:""});
 const [selected,setSelected]=useState(()=>new Set(rows.filter(r=>r.kind==="new").map(r=>r.key)));
 const [status,setStatus]=useState<"DRAFT"|"PUBLISHED">("PUBLISHED");
 const available=rows.filter(r=>status==="PUBLISHED"||r.kind==="new");
 const chosen=available.filter(r=>selected.has(r.key));
 const newCount=chosen.filter(r=>r.kind==="new").length,draftCount=chosen.length-newCount;
 const count=chosen.reduce((n,r)=>n+r.count,0);
 function toggle(key:string,checked:boolean){setSelected(old=>{const next=new Set(old);if(checked)next.add(key);else next.delete(key);return next;});}
 function statusChange(value:"DRAFT"|"PUBLISHED"){setStatus(value);if(value==="DRAFT")setSelected(old=>new Set(rows.filter(r=>r.kind==="new"&&old.has(r.key)).map(r=>r.key)));}
 return <MutationForm action={action} className="mt-4 space-y-4"><ActionErrorAlert state={state}/>
 <input type="hidden" name="level" value={options.level}/><input type="hidden" name="size" value={options.size}/>
 <DashboardPanel title="Pratinjau paket" description={total+" soal belum masuk paket latihan yang siap digunakan."}>
 {!rows.length?<DashboardEmpty title="Tidak ada paket baru yang perlu dibuat" description="Soal terbit yang memenuhi syarat sudah masuk paket latihan atau belum tersedia." action={<Link href="/admin/paket" className="btn btn-outline-primary btn-sm">Lihat daftar paket</Link>}/>:<>
 <div className="flex flex-wrap items-center justify-between gap-2 mb-3"><p className="text-sm text-slate-600">Paket baru otomatis dipilih. Draf lama hanya diterbitkan jika dipilih.</p><button type="button" className="btn btn-outline-primary btn-sm" disabled={pending} onClick={()=>setSelected(chosen.length===available.length?new Set():new Set(available.map(r=>r.key)))}>{chosen.length===available.length?"Batalkan pilihan":"Pilih semua"}</button></div>
 <div className="grid gap-2 max-h-[28rem] overflow-y-auto pr-1" tabIndex={0} aria-label="Daftar pratinjau paket">{rows.map(row=><div className="border border-slate-200 rounded-lg p-3" key={row.key}>
 <label className="flex items-start gap-3 cursor-pointer"><input type="checkbox" className="form-check-input mt-1 shrink-0" name="keys" value={row.key} checked={selected.has(row.key)&&(status==="PUBLISHED"||row.kind==="new")} disabled={pending||(status==="DRAFT"&&row.kind==="draft")} onChange={e=>toggle(row.key,e.target.checked)}/><span className="min-w-0 flex-1"><span className="flex flex-wrap gap-2 items-center"><strong className="break-words">{row.title}</strong><span className={"badge "+(row.kind==="draft"?"text-bg-secondary":"text-bg-success")}>{row.kind==="draft"?"Draf":"Paket baru"}</span></span><span className="block text-xs text-slate-500 mt-1">{row.label} · {row.count} soal</span></span></label>
 <div className="ml-7 mt-2 flex flex-wrap gap-3 items-start"><details className="min-w-0 flex-1 text-sm"><summary className="cursor-pointer text-teal-800">Lihat kode soal</summary><ul className="mt-2 pl-4 list-disc text-xs text-slate-600 break-all">{row.codes.map((code,i)=><li key={i}>{code}</li>)}</ul></details>{row.quizId&&<Link href={"/admin/paket?edit="+row.quizId} target="_blank" className="text-sm text-teal-800 font-semibold">Detail draf</Link>}</div></div>)}</div></>}
 </DashboardPanel>
 {rows.length>0&&<DashboardPanel title="Simpan paket"><fieldset disabled={pending}><legend className="form-label">Status paket baru</legend><label className="flex items-center gap-2 mb-2"><input className="form-check-input" name="status" type="radio" value="PUBLISHED" checked={status==="PUBLISHED"} onChange={()=>statusChange("PUBLISHED")}/> Terbitkan langsung (gratis)</label><label className="flex items-center gap-2"><input className="form-check-input" name="status" type="radio" value="DRAFT" checked={status==="DRAFT"} onChange={()=>statusChange("DRAFT")}/> Simpan sebagai draf</label></fieldset>
 <p className="mt-3 text-sm text-slate-600" aria-live="polite">{chosen.length} paket dipilih · {count} soal{newCount>0?" · "+newCount+" paket baru":""}{draftCount>0?" · "+draftCount+" draf diterbitkan":""}</p>
 {state.error&&<p role="alert" className="alert alert-danger mt-3">{state.error} <Link className="font-semibold" href={"/admin/paket/massal?"+new URLSearchParams({level:options.level,size:String(options.size)})} onClick={e=>{e.preventDefault();window.location.reload();}}>Muat ulang pratinjau</Link></p>}
 <div className="flex flex-wrap gap-2 mt-3"><SubmitButton disabled={!chosen.length} pendingText="Memproses paket…">{status==="PUBLISHED"?"Buat & terbitkan paket":"Simpan draf paket"}</SubmitButton><Link href="/admin/paket" className="btn btn-outline-secondary">Batal</Link></div></DashboardPanel>}
 </MutationForm>;
}
