"use client";
import {useState} from "react";
import {FormModal} from "./form-modal";
import {addAssignment} from "@/app/admin/pengguna/actions";
type Student={id:string;name:string;email:string};
function AssignmentFields({teacherId,students}:{teacherId:string;students:Student[]}){
 const [query,setQuery]=useState(""),[chosen,setChosen]=useState("");
 const shown=students.filter(s=>s.id===chosen||(s.name+" "+s.email).toLowerCase().includes(query.trim().toLowerCase()));
 return <div className="space-y-3">
  <input type="hidden" name="teacherId" value={teacherId}/>
  <label className="block"><span className="form-label">Cari siswa</span><input type="search" className="form-control" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nama atau email"/></label>
  <label className="block"><span className="form-label">Siswa</span><select className="form-select" name="studentId" value={chosen} required onChange={e=>setChosen(e.target.value)}><option value="">Pilih siswa</option>{shown.map(s=><option value={s.id} key={s.id}>{s.name} · {s.email}</option>)}</select></label>
  {!shown.length&&<p className="text-sm text-slate-500">Tidak ada siswa yang cocok.</p>}
 </div>;
}
export function AssignmentModal({teacherId,students}:{teacherId:string;students:Student[]}){
 return <FormModal title="Tambah siswa bimbingan" trigger="+ Tambah siswa" action={addAssignment} submitLabel="Tambahkan siswa" pendingLabel="Menambahkan…"><AssignmentFields teacherId={teacherId} students={students}/></FormModal>;
}
