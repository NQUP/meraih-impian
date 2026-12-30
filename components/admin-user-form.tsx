"use client";
import {useState} from "react";
import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
type UserFormAction = (formData: FormData) => Promise<void>;
type LevelOption = { id: string; name: string };
type CurriculumOption={id:string;name:string;educationLevel:{name:string};class:{name:string}|null};
type ClassOption = { id: string; name: string; educationLevel: { name: string } };

export function AdminUserForm({
  action,
  levels,
  classes,
  subjects,
  user,
}: {
  action: UserFormAction;
  levels: LevelOption[];
  classes: ClassOption[];
  subjects: CurriculumOption[];
  user?: { teacherAllCurriculum?:boolean;teacherCurriculum?:{subjectId:string}[];id: string; name: string; email: string; role: string; educationLevelId: string | null; classId: string | null };
}) {
  const [role,setRole]=useState(user?.role??"STUDENT");
  const [mode,setMode]=useState(user?.teacherAllCurriculum?"all":"limited");
  const [selected,setSelected]=useState(new Set(user?.teacherCurriculum?.map(a=>a.subjectId)??[]));
  const groups=[...new Set(subjects.map(s=>s.educationLevel.name+" · "+(s.class?.name??"Umum (semua kelas)")))];
  function toggle(ids:string[],checked:boolean){setSelected(old=>{const next=new Set(old);for(const id of ids){if(checked)next.add(id);else next.delete(id);}return next;});}
  return <MutationForm className="form-grid" action={action}>
    {user && <input type="hidden" name="id" value={user.id} />}
    <div className="field"><label>Nama</label><input className="form-control" name="name" defaultValue={user?.name} autoComplete="name" required minLength={3} maxLength={120} /></div>
    <div className="field"><label>Email</label><input className="form-control" name="email" type="email" defaultValue={user?.email} autoComplete="email" required maxLength={255} /></div>
    <div className="field"><label>{user ? "Kata sandi baru (opsional)" : "Kata sandi"}</label><input className="form-control" name="password" type="password" autoComplete="new-password" required={!user} minLength={user ? undefined : 8} maxLength={100} /><small>{user ? "Kosongkan jika tidak ingin mengganti kata sandi." : "Minimal 8 karakter."}</small></div>
    <div className="field"><label>Peran</label><select className="form-select" name="role" value={role} onChange={e=>setRole(e.target.value)}><option value="STUDENT">Siswa</option><option value="TEACHER">Guru</option><option value="ADMIN">Admin</option></select></div>
    {role==="STUDENT"&&<><div className="field"><label>Jenjang</label><select className="form-select" name="educationLevelId" defaultValue={user?.educationLevelId ?? ""}><option value="">Tidak ditentukan</option>{levels.map((level) => <option value={level.id} key={level.id}>{level.name}</option>)}</select></div>
    <div className="field"><label>Kelas</label><select className="form-select" name="classId" defaultValue={user?.classId ?? ""}><option value="">Tidak ditentukan</option>{classes.map((item) => <option value={item.id} key={item.id}>{item.educationLevel.name} · {item.name}</option>)}</select></div>
    </>}
    {role==="TEACHER"&&<section className="field-wide border-t pt-4 space-y-3">
      <h3 className="font-semibold">Akses kurikulum guru</h3>
      <p className="text-sm text-slate-600">Admin menentukan mata pelajaran yang bisa dikelola guru, termasuk soal, impor, paket latihan dan tryout.</p>
      <label className="flex gap-2 items-center"><input className="form-check-input" type="radio" name="curriculumMode" value="all" checked={mode==="all"} onChange={()=>setMode("all")}/>Seluruh kurikulum (termasuk pelajaran baru)</label>
      <label className="flex gap-2 items-center"><input className="form-check-input" type="radio" name="curriculumMode" value="limited" checked={mode==="limited"} onChange={()=>setMode("limited")}/>Pilih penugasan khusus</label>
      {mode==="limited"&&<><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold">{selected.size} mata pelajaran dipilih</span><button type="button" className="btn btn-outline-primary btn-sm" onClick={()=>toggle(subjects.map(s=>s.id),selected.size!==subjects.length)}>{selected.size===subjects.length?"Kosongkan semua":"Pilih semua yang tersedia"}</button></div>
      <div className="max-h-96 overflow-auto rounded border">{groups.map(group=>{
        const rows=subjects.filter(s=>s.educationLevel.name+" · "+(s.class?.name??"Umum (semua kelas)")===group);
        const ids=rows.map(s=>s.id),all=ids.every(id=>selected.has(id));
        return <details key={group} className="border-b p-3"><summary className="cursor-pointer font-semibold text-sm">{group} ({ids.filter(id=>selected.has(id)).length}/{ids.length})</summary><label className="mt-3 flex gap-2 items-center text-sm font-medium"><input className="form-check-input" type="checkbox" checked={all} onChange={e=>toggle(ids,e.target.checked)}/>Pilih semua di kelompok ini</label><div className="mt-3 space-y-2">{rows.map(s=><label key={s.id} className="flex gap-2 items-center text-sm"><input type="checkbox" className="form-check-input" checked={selected.has(s.id)} onChange={e=>toggle([s.id],e.target.checked)}/>{s.name}</label>)}</div></details>;
      })}</div>{[...selected].map(id=><input key={id} type="hidden" name="curriculumSubjectIds" value={id}/>)}{!selected.size&&<p className="alert alert-warning mb-0 text-sm">Guru belum dapat membuat soal atau paket sampai penugasan dipilih.</p>}</>}
    </section>}
    <SubmitButton className="btn btn-primary w-fit" pendingText="Menyimpan…">{user ? "Simpan perubahan" : "Tambah pengguna"}</SubmitButton>
  </MutationForm>;
}
