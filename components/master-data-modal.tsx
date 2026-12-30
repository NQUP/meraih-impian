"use client";
import {useState} from "react";
import {FormModal} from "./form-modal";
import {saveMaster} from "@/app/admin/master/actions";
import {masterTabs,type MasterTab} from "@/lib/master-data";

type Option={id:string;name:string};
type ClassOption=Option&{educationLevelId:string};
type RecordData={id:string;name:string;description?:string|null;sortOrder?:number;educationLevelId?:string;classId?:string|null;subjectId?:string};
export type MasterOptions={levels:Option[];classes:ClassOption[];subjects:Option[]};

function MasterFields({kind,options,record}:{kind:MasterTab;options:MasterOptions;record?:RecordData}){
 const [level,setLevel]=useState(record?.educationLevelId??"");
 const [cls,setClass]=useState(record?.classId??"");
 const limit=kind==="subject"?100:kind==="topic"?150:50;
 const placeholders={level:"Contoh: MA",class:"Contoh: Kelas 7",subject:"Contoh: Matematika",topic:"Contoh: Pecahan"};
 return <div className="space-y-3">
  <input type="hidden" name="kind" value={kind}/>{record&&<input type="hidden" name="id" value={record.id}/>}
  {(kind==="class"||kind==="subject")&&<label className="block"><span className="form-label">Jenjang</span><select className="form-select" name="educationLevelId" value={level} onChange={e=>{setLevel(e.target.value);setClass("");}} required><option value="">Pilih jenjang</option>{options.levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>}
  {kind==="subject"&&<label className="block"><span className="form-label">Kelas</span><select className="form-select" name="classId" value={cls} onChange={e=>setClass(e.target.value)} disabled={!level}><option value="">Semua kelas</option>{options.classes.filter(c=>c.educationLevelId===level).map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>}
  {kind==="topic"&&<label className="block"><span className="form-label">Mata pelajaran</span><select className="form-select" name="subjectId" defaultValue={record?.subjectId??""} required><option value="">Pilih mata pelajaran</option>{options.subjects.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></label>}
  <label className="block"><span className="form-label">Nama {masterTabs[kind].toLowerCase()}</span><input name="name" className="form-control" defaultValue={record?.name??""} required maxLength={limit} placeholder={placeholders[kind]}/></label>
  {kind!=="class"&&<label className="block"><span className="form-label">Deskripsi (opsional)</span><textarea name="description" className="form-control" defaultValue={record?.description??""} rows={3}/></label>}
  {(kind==="level"||kind==="class")&&<label className="block"><span className="form-label">Urutan tampil</span><input name="sortOrder" type="number" className="form-control" min={0} max={2147483647} step={1} required defaultValue={record?.sortOrder??(kind==="level"?5:1)}/></label>}
 </div>;
}

export function MasterDataModal({kind,options,record,initialOpen=false}:{kind:MasterTab;options:MasterOptions;record?:RecordData;initialOpen?:boolean}){
 const label=masterTabs[kind].toLowerCase();
 return <FormModal title={(record?"Edit ":"Tambah ")+label} trigger={record?"Edit":"+ Tambah "+label} triggerClassName={record?"btn btn-outline-primary btn-sm":"btn btn-primary btn-sm"} action={saveMaster} submitLabel={record?"Simpan perubahan":"Simpan "+label} initialOpen={initialOpen} legacyQuery={initialOpen?"baru":undefined}>
  <MasterFields kind={kind} options={options} record={record}/>
 </FormModal>;
}
