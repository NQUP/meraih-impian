import Link from "next/link";
import { deleteResourceAction, updateClassAction, updateLevelAction, updateSubjectAction, updateTopicAction } from "@/app/actions";
import { PageIntro } from "@/components/page-intro";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function DeleteButton({ resource, id }: { resource: "level" | "class" | "subject" | "topic"; id: string }) {
  return <>
    <input type="hidden" name="resource" value={resource} />
    <input type="hidden" name="id" value={id} />
    <button aria-label={`Hapus ${resource}`} className="btn btn-outline-danger btn-sm w-fit" data-item-id={id} formAction={deleteResourceAction} type="submit">Hapus</button>
  </>;
}

export default async function MasterManager() {
  await requireAdmin();
  const [levels, classes, subjects, topics] = await Promise.all([
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.class.findMany({ include: { educationLevel: true }, orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }] }),
    prisma.subject.findMany({ include: { educationLevel: true, class: true }, orderBy: { name: "asc" } }),
    prisma.topic.findMany({ include: { subject: true }, orderBy: { name: "asc" } }),
  ]);
  return <>
    <PageIntro eyebrow="Fondasi konten" title="Master data" description="Perbarui dan bersihkan jenjang, kelas, mata pelajaran, serta topik. Sistem menolak penghapusan data yang masih digunakan." />
    <section className="content-section"><div className="shell">
      <div className="mb-4 flex justify-end"><Link className="btn btn-primary w-fit" href="/admin/tambah">+ Tambah data master</Link></div>
      <section className="admin-panel"><h2>Jenjang pendidikan</h2><div className="manage-stack">{levels.map((level) =>
        <details key={level.id} className="manage-item"><summary><span><strong>{level.name}</strong><small>{level.description ?? "Tanpa deskripsi"}</small></span><span>Edit</span></summary>
          <form className="form-grid" action={updateLevelAction}>
            <input type="hidden" name="id" value={level.id} />
            <div className="field"><label>Nama</label><input className="form-control" name="name" defaultValue={level.name} /></div>
            <div className="field"><label>Urutan</label><input className="form-control" name="sortOrder" type="number" defaultValue={level.sortOrder} /></div>
            <div className="field field-wide"><label>Deskripsi</label><input className="form-control" name="description" defaultValue={level.description ?? ""} /></div>
            <button className="btn btn-primary w-fit" type="submit">Simpan</button><DeleteButton resource="level" id={level.id} />
          </form>
        </details>)}</div></section>
      <section className="admin-panel"><h2>Kelas</h2><div className="manage-stack">{classes.map((item) =>
        <details key={item.id} className="manage-item"><summary><span><strong>{item.name}</strong><small>{item.educationLevel.name}</small></span><span>Edit</span></summary>
          <form className="form-grid" action={updateClassAction}>
            <input type="hidden" name="id" value={item.id} />
            <div className="field"><label>Jenjang</label><select className="form-select" name="educationLevelId" defaultValue={item.educationLevelId}>{levels.map((level) => <option value={level.id} key={level.id}>{level.name}</option>)}</select></div>
            <div className="field"><label>Nama</label><input className="form-control" name="name" defaultValue={item.name} /></div>
            <div className="field"><label>Urutan</label><input className="form-control" type="number" name="sortOrder" defaultValue={item.sortOrder} /></div>
            <button className="btn btn-primary w-fit" type="submit">Simpan</button><DeleteButton resource="class" id={item.id} />
          </form>
        </details>)}</div></section>
      <section className="admin-panel"><h2>Mata pelajaran</h2><div className="manage-stack">{subjects.map((item) =>
        <details key={item.id} className="manage-item"><summary><span><strong>{item.name}</strong><small>{item.educationLevel.name}{item.class ? ` · ${item.class.name}` : " · Semua kelas"}</small></span><span>Edit</span></summary>
          <form className="form-grid" action={updateSubjectAction}>
            <input type="hidden" name="id" value={item.id} />
            <div className="field"><label>Jenjang</label><select className="form-select" name="educationLevelId" defaultValue={item.educationLevelId}>{levels.map((level) => <option value={level.id} key={level.id}>{level.name}</option>)}</select></div>
            <div className="field"><label>Kelas</label><select className="form-select" name="classId" defaultValue={item.classId ?? ""}><option value="">Semua kelas</option>{classes.map((classItem) => <option value={classItem.id} key={classItem.id}>{classItem.educationLevel.name} - {classItem.name}</option>)}</select></div>
            <div className="field"><label>Nama</label><input className="form-control" name="name" defaultValue={item.name} /></div>
            <div className="field field-wide"><label>Deskripsi</label><input className="form-control" name="description" defaultValue={item.description ?? ""} /></div>
            <button className="btn btn-primary w-fit" type="submit">Simpan</button><DeleteButton resource="subject" id={item.id} />
          </form>
        </details>)}</div></section>
      <section className="admin-panel"><h2>Topik</h2><div className="manage-stack">{topics.map((item) =>
        <details key={item.id} className="manage-item"><summary><span><strong>{item.name}</strong><small>{item.subject.name}</small></span><span>Edit</span></summary>
          <form className="form-grid" action={updateTopicAction}>
            <input type="hidden" name="id" value={item.id} />
            <div className="field"><label>Mata pelajaran</label><select className="form-select" name="subjectId" defaultValue={item.subjectId}>{subjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.name}</option>)}</select></div>
            <div className="field"><label>Nama</label><input className="form-control" name="name" defaultValue={item.name} /></div>
            <div className="field field-wide"><label>Deskripsi</label><input className="form-control" name="description" defaultValue={item.description ?? ""} /></div>
            <button className="btn btn-primary w-fit" type="submit">Simpan</button><DeleteButton resource="topic" id={item.id} />
          </form>
        </details>)}</div></section>
    </div></section>
  </>;
}
