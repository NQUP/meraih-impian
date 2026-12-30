"use client";
import {useId,useState} from "react";
import {saveGroup} from "@/app/guru/kelas/actions";
import {FormModal} from "./form-modal";
type Student={id:string;name:string;className:string};
type Initial={id:string;name:string;selected:string[]};

function GroupFields({students,initial}:{students:Student[];initial?:Initial}){
 const [q,setQ]=useState("");const [selected,setSelected]=useState(initial?.selected??[]);
 const searchId=useId();
 const visible=students.filter(s=>[s.name,s.className].join(" ").toLowerCase().includes(q.toLowerCase()));
 return <div className="space-y-4">
 {initial&&<input type="hidden" name="id" value={initial.id}/>}
 <label className="block"><span className="form-label">Nama kelas</span><input className="form-control" name="name" required minLength={3} maxLength={80} defaultValue={initial?.name} placeholder="Contoh: Matematika kelas 7A"/></label>
 <div><div className="flex flex-wrap items-center justify-between gap-2"><label htmlFor={searchId} className="form-label">Anggota kelas</label><span className="text-sm text-slate-500" aria-live="polite">{selected.length} / 100 dipilih</span></div>
 <input id={searchId} className="form-control mb-2" value={q} onChange={e=>setQ(e.target.value)} placeholder="Cari siswa bimbingan"/>
 {selected.map(id=><input key={id} type="hidden" name="students" value={id}/>)}
 <div className="max-h-64 overflow-auto rounded-lg border">{visible.map(s=><label key={s.id} className="flex cursor-pointer items-center gap-3 border-b p-3 last:border-0"><input className="form-check-input" type="checkbox" checked={selected.includes(s.id)} disabled={!selected.includes(s.id)&&selected.length>=100} onChange={e=>setSelected(old=>e.target.checked?[...old,s.id]:old.filter(id=>id!==s.id))}/><span><strong className="block text-sm">{s.name}</strong><small className="text-slate-500">{s.className}</small></span></label>)}{!visible.length&&<p className="p-4 text-sm text-slate-500">{students.length?"Tidak ada siswa yang cocok.":"Belum ada siswa yang ditugaskan admin. Kamu tetap dapat membuat kelas kosong."}</p>}</div>
 </div></div>;
}

export function GroupForm({students,initial,initialOpen=false,trigger}:{students:Student[];initial?:Initial;initialOpen?:boolean;trigger?:string}){
 return <FormModal title={initial?"Edit kelas bimbingan":"Buat kelas bimbingan"} trigger={trigger??(initial?"Edit kelas":"+ Kelas baru")} triggerClassName={initial?"btn btn-outline-secondary btn-sm":"btn btn-primary btn-sm"} action={saveGroup} submitLabel="Simpan kelas" size="large" initialOpen={initialOpen} legacyQuery={initialOpen?(initial?"edit":"baru"):undefined}>
  <GroupFields students={students} initial={initial}/>
 </FormModal>;
}
