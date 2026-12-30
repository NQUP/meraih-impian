import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import { deleteResourceAction, updateClassAction, updateLevelAction, updateSubjectAction, updateTopicAction } from "@/app/actions";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {Feedback,PageNav} from "@/components/workspace-controls";
import {ConfirmSubmit} from "@/components/confirm-submit";
import {cleanQuery,pageNumber} from "@/lib/guided-learning";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function MasterManager({searchParams}:{searchParams:Promise<{tab?:string;q?:string;page?:string;message?:string;error?:string}>}) {
  await requireAdmin();
  const [levels, classes, subjects, topics] = await Promise.all([
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.class.findMany({ include: { educationLevel: true }, orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }] }),
    prisma.subject.findMany({ include: { educationLevel: true, class: true }, orderBy: { name: "asc" } }),
    prisma.topic.findMany({ include: { subject: {include:{educationLevel:true,class:true}} }, orderBy: { name: "asc" } }),
  ]);
  const p=await searchParams;
  const tabs={level:"Jenjang",class:"Kelas",subject:"Mata pelajaran",topic:"Topik"} as const;
  const tab=p.tab&&Object.hasOwn(tabs,p.tab)?p.tab as keyof typeof tabs:"level",q=cleanQuery(p.q),limit=20;
  const contains=(text:string)=>text.toLowerCase().includes(q.toLowerCase());
  const filteredLevels=levels.filter(v=>contains(v.name+" "+(v.description??"")));
  const filteredClasses=classes.filter(v=>contains(v.educationLevel.name+" "+v.name));
  const filteredSubjects=subjects.filter(v=>contains(v.educationLevel.name+" "+(v.class?.name??"Umum")+" "+v.name));
  const filteredTopics=topics.filter(v=>contains(v.subject.name+" "+v.name));
  const total={level:filteredLevels.length,class:filteredClasses.length,subject:filteredSubjects.length,topic:filteredTopics.length}[tab],page=Math.min(pageNumber(p.page),Math.max(1,Math.ceil(total/limit)));
  const visible=<T,>(items:T[])=>items.slice((page-1)*limit,page*limit);
  return <div className="dashboard-page"><DashboardHeading title="Data master" description="Kelola struktur jenjang, kelas, pelajaran dan topik." actions={<Link className="btn btn-primary btn-sm" href={"/admin/tambah?tab="+tab}>+ Tambah {tabs[tab].toLowerCase()}</Link>}/><Feedback error={p.error} message={p.message}/>
  <section className="dashboard-panel"><nav className="nav nav-pills gap-2 mb-4" aria-label="Jenis data master">{Object.entries(tabs).map(([key,label])=><Link className={"nav-link "+(tab===key?"active":"")} aria-current={tab===key?"page":undefined} href={"/admin/master?tab="+key} key={key}>{label}</Link>)}</nav>
  <FilterForm action="" className="workspace-filter"><input name="tab" type="hidden" value={tab}/><label className="workspace-filter-search"><span className="form-label">Cari {tabs[tab].toLowerCase()}</span><input className="form-control" name="q" defaultValue={q} placeholder="Cari nama atau jenjang"/></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Cari</SubmitButton>{q&&<Link href={"/admin/master?tab="+tab} className="btn btn-outline-secondary">Reset</Link>}</div></FilterForm>
      {tab==="level"&&<div className="manage-stack">{visible(filteredLevels).map((level) =>
        <details key={level.id} className="manage-item"><summary><span><strong>{level.name}</strong><small>{level.description ?? "Tanpa deskripsi"}</small></span><span>Edit</span></summary>
          <MutationForm className="form-grid" action={updateLevelAction}>
            <input type="hidden" name="id" value={level.id} />
            <div className="field"><label>Nama</label><input className="form-control" name="name" defaultValue={level.name} /></div>
            <div className="field"><label>Urutan</label><input className="form-control" name="sortOrder" type="number" defaultValue={level.sortOrder} /></div>
            <div className="field field-wide"><label>Deskripsi</label><input className="form-control" name="description" defaultValue={level.description ?? ""} /></div>
            <SubmitButton className="btn btn-primary w-fit" pendingText="Menyimpan…">Simpan</SubmitButton></MutationForm><div className="mb-3"><ConfirmSubmit action={deleteResourceAction} fields={{resource:"level",id:level.id}} title="Hapus data master?" label="Hapus" description="Data hanya dapat dihapus jika tidak digunakan oleh data lain."/></div>
        </details>)}</div>}
      {tab==="class"&&<div className="manage-stack">{visible(filteredClasses).map((item) =>
        <details key={item.id} className="manage-item"><summary><span><strong>{item.name}</strong><small>{item.educationLevel.name}</small></span><span>Edit</span></summary>
          <MutationForm className="form-grid" action={updateClassAction}>
            <input type="hidden" name="id" value={item.id} />
            <div className="field"><label>Jenjang</label><select className="form-select" name="educationLevelId" defaultValue={item.educationLevelId}>{levels.map((level) => <option value={level.id} key={level.id}>{level.name}</option>)}</select></div>
            <div className="field"><label>Nama</label><input className="form-control" name="name" defaultValue={item.name} /></div>
            <div className="field"><label>Urutan</label><input className="form-control" type="number" name="sortOrder" defaultValue={item.sortOrder} /></div>
            <SubmitButton className="btn btn-primary w-fit" pendingText="Menyimpan…">Simpan</SubmitButton></MutationForm><div className="mb-3"><ConfirmSubmit action={deleteResourceAction} fields={{resource:"class",id:item.id}} title="Hapus data master?" label="Hapus" description="Data hanya dapat dihapus jika tidak digunakan oleh data lain."/></div>
        </details>)}</div>}
      {tab==="subject"&&<div className="manage-stack">{visible(filteredSubjects).map((item) =>
        <details key={item.id} className="manage-item"><summary><span><strong>{item.name}</strong><small>{item.educationLevel.name}{item.class ? ` · ${item.class.name}` : " · Semua kelas"}</small></span><span>Edit</span></summary>
          <MutationForm className="form-grid" action={updateSubjectAction}>
            <input type="hidden" name="id" value={item.id} />
            <div className="field"><label>Jenjang</label><select className="form-select" name="educationLevelId" defaultValue={item.educationLevelId}>{levels.map((level) => <option value={level.id} key={level.id}>{level.name}</option>)}</select></div>
            <div className="field"><label>Kelas</label><select className="form-select" name="classId" defaultValue={item.classId ?? ""}><option value="">Semua kelas</option>{classes.map((classItem) => <option value={classItem.id} key={classItem.id}>{classItem.educationLevel.name} - {classItem.name}</option>)}</select></div>
            <div className="field"><label>Nama</label><input className="form-control" name="name" defaultValue={item.name} /></div>
            <div className="field field-wide"><label>Deskripsi</label><input className="form-control" name="description" defaultValue={item.description ?? ""} /></div>
            <SubmitButton className="btn btn-primary w-fit" pendingText="Menyimpan…">Simpan</SubmitButton></MutationForm><div className="mb-3"><ConfirmSubmit action={deleteResourceAction} fields={{resource:"subject",id:item.id}} title="Hapus data master?" label="Hapus" description="Data hanya dapat dihapus jika tidak digunakan oleh data lain."/></div>
        </details>)}</div>}
      {tab==="topic"&&<div className="manage-stack">{visible(filteredTopics).map((item) =>
        <details key={item.id} className="manage-item"><summary><span><strong>{item.name}</strong><small>{item.subject.educationLevel.name} · {item.subject.class?.name??"Umum"} · {item.subject.name}</small></span><span>Edit</span></summary>
          <MutationForm className="form-grid" action={updateTopicAction}>
            <input type="hidden" name="id" value={item.id} />
            <div className="field"><label>Mata pelajaran</label><select className="form-select" name="subjectId" defaultValue={item.subjectId}>{subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.educationLevel.name} · {subject.class?.name??"Umum"} · {subject.name}</option>)}</select></div>
            <div className="field"><label>Nama</label><input className="form-control" name="name" defaultValue={item.name} /></div>
            <div className="field field-wide"><label>Deskripsi</label><input className="form-control" name="description" defaultValue={item.description ?? ""} /></div>
            <SubmitButton className="btn btn-primary w-fit" pendingText="Menyimpan…">Simpan</SubmitButton></MutationForm><div className="mb-3"><ConfirmSubmit action={deleteResourceAction} fields={{resource:"topic",id:item.id}} title="Hapus data master?" label="Hapus" description="Data hanya dapat dihapus jika tidak digunakan oleh data lain."/></div>
        </details>)}</div>}
    {!total&&<DashboardEmpty title="Tidak ada data yang cocok"/>}<PageNav page={page} total={total} limit={limit} href={n=>"/admin/master?"+new URLSearchParams({tab,q,page:String(n)})}/></section></div>;
}
