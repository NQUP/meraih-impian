import Link from "next/link";
import { deleteResourceAction, updateQuestionAction } from "@/app/actions";
import { PageIntro } from "@/components/page-intro";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function QuestionManager({ searchParams }: { searchParams: Promise<{ edit?: string; q?: string }> }) {
  await requireAdmin();
  const { edit, q } = await searchParams;
  const where = q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { content: { contains: q, mode: "insensitive" as const } }] } : {};
  const [questions, levels, classes, subjects, topics, selected] = await Promise.all([
    prisma.question.findMany({ where, include: { subject: true, topic: true }, orderBy: { updatedAt: "desc" }, take: 60 }),
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.class.findMany({ include: { educationLevel: true }, orderBy: { sortOrder: "asc" } }),
    prisma.subject.findMany({ orderBy: { name: "asc" } }),
    prisma.topic.findMany({ include: { subject: true }, orderBy: { name: "asc" } }),
    edit ? prisma.question.findUnique({ where: { id: edit }, include: { options: { orderBy: { sortOrder: "asc" } } } }) : null,
  ]);
  const option = (label: string) => selected?.options.find((item) => item.label === label)?.content ?? "";

  return <>
    <PageIntro eyebrow="Konten pembelajaran" title="Bank soal admin" description="Tambahkan, cari, perbarui, dan hapus soal tanpa bergantung pada data demonstrasi." />
    <section className="content-section"><div className="shell"><div className="admin-workspace">
      <aside className="admin-rail">
        <Link className="button" href="/admin/soal/baru">+ Soal baru</Link>
        <p>Gunakan kode soal unik agar materi mudah dilacak.</p>
        <form className="search-form"><input name="q" defaultValue={q} placeholder="Cari kode atau teks soal" /><button className="button button-small">Cari</button></form>
        <div className="question-list">{questions.map((question) => <Link className={`question-list-item ${selected?.id === question.id ? "active" : ""}`} href={`/admin/soal?edit=${question.id}`} key={question.id}>
          <strong>{question.code}</strong><span>{question.content.slice(0, 82)}...</span><small>{question.subject.name} · {question.status}</small>
        </Link>)}</div>
      </aside>
      <section className="admin-panel editor-panel">
        <div className="editor-title"><div><p className="eyebrow">{selected ? "Edit soal" : "Pilih soal"}</p><h2>{selected ? selected.code : "Kelola soal dari daftar"}</h2></div>
          {selected && <form action={deleteResourceAction}><input type="hidden" name="resource" value="question" /><input type="hidden" name="id" value={selected.id} /><button className="button button-danger button-small">Hapus soal</button></form>}
        </div>
        {selected ? <form className="form-grid" action={updateQuestionAction}>
          <input type="hidden" name="id" value={selected.id} />
          <div className="field"><label>Kode soal</label><input name="code" defaultValue={selected.code} required /></div>
          <div className="field"><label>Status</label><select name="status" defaultValue={selected.status}><option>DRAFT</option><option>REVIEW</option><option>PUBLISHED</option></select></div>
          <div className="field"><label>Jenjang</label><select name="educationLevelId" defaultValue={selected.educationLevelId}>{levels.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label>Kelas</label><select name="classId" defaultValue={selected.classId ?? ""}><option value="">Tidak spesifik</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.educationLevel.name} - {item.name}</option>)}</select></div>
          <div className="field"><label>Mata pelajaran</label><select name="subjectId" defaultValue={selected.subjectId}>{subjects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label>Topik</label><select name="topicId" defaultValue={selected.topicId ?? ""}><option value="">Tidak spesifik</option>{topics.map((item) => <option key={item.id} value={item.id}>{item.subject.name} - {item.name}</option>)}</select></div>
          <div className="field"><label>Kesulitan</label><select name="difficulty" defaultValue={selected.difficulty}><option value="1">Mudah</option><option value="2">Sedang</option><option value="3">Sulit</option></select></div>
          <div className="field"><label>Kunci jawaban</label><select name="correctAnswer" defaultValue={selected.correctAnswer}><option>A</option><option>B</option><option>C</option><option>D</option></select></div>
          <div className="field field-wide"><label>Pertanyaan</label><textarea name="content" defaultValue={selected.content} required /></div>
          {["A", "B", "C", "D"].map((label) => <div className="field" key={label}><label>Opsi {label}</label><input name={`option${label}`} defaultValue={option(label)} required /></div>)}
          <div className="field field-wide"><label>Pembahasan</label><textarea name="explanation" defaultValue={selected.explanation ?? ""} required /></div>
          <button className="button" type="submit">Simpan perubahan soal</button>
        </form> : <div className="empty">Pilih satu soal pada panel kiri untuk mengubah seluruh detail, pilihan jawaban, status, dan pembahasannya.</div>}
      </section>
    </div></div></section>
  </>;
}
