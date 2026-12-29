import { QuestionImageField } from "@/components/question-image-field";
import Link from "next/link";
import { deleteResourceAction, updateQuestionAction } from "@/app/actions";
import { PageIntro } from "@/components/page-intro";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function QuestionManager({ searchParams }: { searchParams: Promise<{ edit?: string; q?: string; page?:string }> }) {
  await requireAdmin();
  const { edit, q, page:p } = await searchParams;
  const page=Number.isSafeInteger(Number(p)) && Number(p)>0?Math.min(Number(p),10000):1;
  const link=(n:number)=>`/admin/soal?page=${n}&q=${encodeURIComponent(q??"")}`;
  const where = q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { content: { contains: q, mode: "insensitive" as const } }] } : {};
  const [questions, levels, classes, subjects, topics, selected] = await Promise.all([
    prisma.question.findMany({ where, include: { subject: true, topic: true }, orderBy: { updatedAt: "desc" }, skip:(page-1)*60,take:60 }),
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.class.findMany({ include: { educationLevel: true }, orderBy: { sortOrder: "asc" } }),
    prisma.subject.findMany({ orderBy: { name: "asc" }, include:{educationLevel:true,class:true} }),
    prisma.topic.findMany({ include: { subject: {include:{educationLevel:true,class:true}} }, orderBy: { name: "asc" } }),
    edit ? prisma.question.findUnique({ where: { id: edit }, include: { options: { orderBy: { sortOrder: "asc" } } } }) : null,
  ]);
  const option = (label: string) => selected?.options.find((item) => item.label === label)?.content ?? "";

  return <>
    <PageIntro eyebrow="Konten pembelajaran" title="Bank soal admin" description="Tambahkan, cari, perbarui, dan hapus soal tanpa bergantung pada data demonstrasi." />
    <section className="content-section"><div className="shell"><div className="admin-workspace">
      <aside className="admin-rail">
        <Link className="btn btn-primary w-fit" href="/admin/soal/baru">+ Soal baru</Link><Link className="btn btn-outline-primary w-fit" href="/admin/review">Review soal</Link>
        <p>Gunakan kode soal unik agar materi mudah dilacak.</p>
        <form className="search-form"><input className="form-control" name="q" defaultValue={q} placeholder="Cari kode atau teks soal" /><button className="btn btn-primary btn-sm w-fit">Cari</button></form>
        <div className="question-list">{questions.map((question) => <Link className={`question-list-item ${selected?.id === question.id ? "active" : ""}`} href={`/admin/soal?edit=${question.id}`} key={question.id}>
          <strong>{question.code}</strong><span>{question.content.slice(0, 82)}...</span><small>{question.subject.name} · {question.status}</small>
        </Link>)}</div>
        <nav className="mt-3 flex justify-between text-sm text-teal-800">{page>1&&<Link href={link(page-1)}>← Kembali</Link>}{questions.length===60&&<Link href={link(page+1)}>Lanjut →</Link>}</nav>
      </aside>
      <section className="admin-panel editor-panel">
        <div className="editor-title"><div><p className="eyebrow">{selected ? "Edit soal" : "Pilih soal"}</p><h2>{selected ? selected.code : "Kelola soal dari daftar"}</h2></div>
          {selected && <form action={deleteResourceAction}><input type="hidden" name="resource" value="question" /><input type="hidden" name="id" value={selected.id} /><button className="btn btn-outline-danger btn-sm w-fit">Hapus soal</button></form>}
        </div>
        {selected?.reviewNote&&<p className="alert alert-warning">Catatan revisi: {selected.reviewNote}</p>}
        {selected ? <form className="form-grid" action={updateQuestionAction}>
          <input type="hidden" name="id" value={selected.id} />
          <div className="field"><label>Kode soal</label><input className="form-control" name="code" defaultValue={selected.code} required /></div>
          <div className="field"><label>Status</label><select className="form-select" name="status" defaultValue={selected.status}><option>DRAFT</option><option>REVIEW</option><option>PUBLISHED</option></select></div>
          <div className="field"><label>Jenjang</label><select className="form-select" name="educationLevelId" defaultValue={selected.educationLevelId}>{levels.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label>Kelas</label><select className="form-select" name="classId" defaultValue={selected.classId ?? ""}><option value="">Tidak spesifik</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.educationLevel.name} - {item.name}</option>)}</select></div>
          <div className="field"><label>Mata pelajaran</label><select className="form-select" name="subjectId" defaultValue={selected.subjectId}>{subjects.map((item) => <option key={item.id} value={item.id}>{item.educationLevel.name} · {item.class?.name??"Umum"} · {item.name}</option>)}</select></div>
          <div className="field"><label>Topik</label><select className="form-select" name="topicId" defaultValue={selected.topicId ?? ""}><option value="">Tidak spesifik</option>{topics.map((item) => <option key={item.id} value={item.id}>{item.subject.educationLevel.name} · {item.subject.class?.name??"Umum"} · {item.subject.name} · {item.name}</option>)}</select></div>
          <div className="field"><label>Kesulitan</label><select className="form-select" name="difficulty" defaultValue={selected.difficulty}><option value="1">Mudah</option><option value="2">Sedang</option><option value="3">Sulit</option></select></div>
          <div className="field"><label>Kunci jawaban</label><select className="form-select" name="correctAnswer" defaultValue={selected.correctAnswer}><option>A</option><option>B</option><option>C</option><option>D</option></select></div>
          <QuestionImageField key={selected.id} initial={selected.imageUrl??""} /><div className="field"><label>Semester</label><select className="form-select" name="semester" defaultValue={selected.semester?.toString()??""}><option value="">Semua</option><option value="1">1</option><option value="2">2</option></select></div><div className="field"><label>Kurikulum</label><input className="form-control" name="curriculum" maxLength={80} defaultValue={selected.curriculum??""}/></div><div className="field field-wide"><label>Pertanyaan</label><small className="text-xs text-slate-500">Rumus: gunakan <code>{String.raw`\(\frac{1}{2}\)`}</code> untuk pecahan.</small><textarea className="form-control" name="content" defaultValue={selected.content} required /></div>
          {["A", "B", "C", "D"].map((label) => <div className="field" key={label}><label>Opsi {label}</label><input className="form-control" name={`option${label}`} defaultValue={option(label)} required /></div>)}
          <div className="field field-wide"><label>Pembahasan</label><textarea className="form-control" name="explanation" defaultValue={selected.explanation ?? ""} required /></div>
          <div className="field field-wide rounded-lg border border-teal-100 bg-teal-50 p-4"><h3 className="font-bold text-teal-900">Preview versi tersimpan</h3><p className="mt-2 whitespace-pre-wrap">{selected.content}</p>{selected.options.map(o=><div key={o.id} className={`mt-2 rounded-lg p-3 ${o.label===selected.correctAnswer?"bg-emerald-100 text-emerald-900":"bg-white"}`}>{o.label}. {o.content}</div>)}<p className="mt-3 text-sm">{selected.explanation}</p></div><button className="btn btn-primary w-fit" type="submit">Simpan perubahan soal</button>
        </form> : <div className="empty">Pilih satu soal pada panel kiri untuk mengubah seluruh detail, pilihan jawaban, status, dan pembahasannya.</div>}
      </section>
    </div></div></section>
  </>;
}
