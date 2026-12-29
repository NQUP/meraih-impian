import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { MathText } from "@/components/math-text";
import { saveMaterial } from "@/app/materi-actions";
import { prisma } from "@/lib/prisma";

type Params = { edit?: string; q?: string; page?: string; message?: string; error?: string };
const statusLabel = { DRAFT: "Draf / perlu revisi", REVIEW: "Menunggu review", PUBLISHED: "Terbit" };

export async function MaterialManager({ userId, teacher, params }: { userId: string; teacher: boolean; params: Params }) {
  const path = teacher ? "/guru/materi" : "/admin/materi";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const rawPage = Number(params.page ?? 1);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 1000) : 1;
  const owner = teacher ? { authorId: userId } : {};
  const topicContext = { subject: { include: { educationLevel: true, class: true } } } as const;
  const [materials, selected, available] = await Promise.all([
    prisma.learningMaterial.findMany({ where: { ...owner, ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { topic: { name: { contains: q, mode: "insensitive" } } }] } : {}) }, include: { topic: { include: topicContext } }, orderBy: { updatedAt: "desc" }, take: 25, skip: (page - 1) * 25 }),
    z.string().uuid().safeParse(params.edit).success ? prisma.learningMaterial.findFirst({ where: { id: params.edit, ...owner }, include: { topic: { include: topicContext } } }) : null,
    prisma.topic.findMany({ where: { material: null, ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { subject: { name: { contains: q, mode: "insensitive" } } }] } : {}) }, include: topicContext, orderBy: [{ subject: { name: "asc" } }, { name: "asc" }], take: 300 }),
  ]);
  if (params.edit && !selected) notFound();
  const readonly = teacher && selected?.status === "PUBLISHED";
  const topics = selected ? [selected.topic, ...available] : available;
  const url = (n: number) => path + "?" + new URLSearchParams({ q, page: String(n) });
  return <div className="mx-auto max-w-7xl px-5 py-8 sm:px-7">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-bold">Materi pembelajaran</h1><p className="mt-2 text-sm text-slate-600">{teacher ? "Tulis materi dan contoh latihan. Admin meninjau sebelum publikasi." : "Kelola dan terbitkan modul belajar gratis per topik."}</p></div><Link href={path} className="btn btn-primary">Materi baru</Link></div>
    {params.error && <p className="alert alert-danger mt-4" role="alert">{params.error}</p>}{params.message && <p className="alert alert-success mt-4" role="status">{params.message}</p>}
    <form className="mt-5 flex flex-wrap gap-2"><input className="form-control min-w-0 flex-1" name="q" aria-label="Cari materi atau topik" placeholder="Cari judul, topik atau pelajaran" defaultValue={q}/><button className="btn btn-outline-primary">Cari</button></form>
    <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(220px,1fr)_2fr]">
      <aside className="mi-workspace-card p-4"><h2 className="mb-3 font-bold">Daftar materi</h2>{materials.map(m=><Link key={m.id} className="block rounded-lg border p-3 mb-2 hover:border-teal-500" href={path + "?edit=" + m.id}><strong className="block text-sm">{m.title}</strong><p className="mt-1 text-xs text-slate-600">{m.topic.subject.educationLevel.name} · {m.topic.subject.class?.name ?? "Umum"} · {m.topic.subject.name}</p><span className="badge text-bg-light mt-2">{statusLabel[m.status]}</span></Link>)}
      {!materials.length && <p className="text-sm text-slate-500">Belum ada materi.</p>}
      <nav className="mt-3 flex justify-between text-sm">{page>1&&<Link href={url(page-1)}>Sebelumnya</Link>}{materials.length===25&&<Link href={url(page+1)}>Berikutnya</Link>}</nav></aside>
      <section className="mi-workspace-card min-w-0 p-5"><h2 className="mb-4 text-xl font-bold">{selected ? selected.title : "Tulis materi baru"}</h2>
        {selected?.reviewNote && <p className="alert alert-warning" role="status">Catatan revisi: {selected.reviewNote}</p>}
        {readonly && selected ? <><p className="mb-4 text-sm text-slate-600">Materi sudah terbit. Hubungi admin untuk perubahan.</p><Link className="btn btn-outline-primary" href={"/materi/" + selected.id}>Lihat materi</Link></> : topics.length ? <form action={saveMaterial} className="space-y-4">
          <input type="hidden" name="id" value={selected?.id ?? ""}/>
          <label className="block"><span className="form-label">Topik</span><select name="topicId" className="form-select" defaultValue={selected?.topicId ?? ""} required><option value="" disabled>Pilih topik</option>{topics.map(t=><option key={t.id} value={t.id}>{t.subject.educationLevel.name} · {t.subject.class?.name ?? "Umum"} · {t.subject.name} · {t.name}</option>)}</select></label>
          <label className="block"><span className="form-label">Judul</span><input name="title" className="form-control" minLength={5} maxLength={160} defaultValue={selected?.title} required/></label>
          <label className="block"><span className="form-label">Ringkasan</span><textarea name="summary" className="form-control" rows={2} minLength={10} maxLength={500} defaultValue={selected?.summary} required/></label>
          <label className="block"><span className="form-label">Penjelasan materi</span><textarea name="content" className="form-control" rows={9} minLength={30} maxLength={30000} defaultValue={selected?.content} required/><span className="form-text">Gunakan paragraf dan baris baru. Rumus matematika dapat ditulis dengan sintaks KaTeX.</span></label>
          <label className="block"><span className="form-label">Contoh soal dan pembahasan</span><textarea name="example" className="form-control" rows={5} minLength={10} maxLength={10000} defaultValue={selected?.example} required/></label>
          {teacher ? <input type="hidden" name="status" value="REVIEW"/> : <><label className="block"><span className="form-label">Status publikasi</span><select className="form-select" name="status" defaultValue={selected?.status ?? "REVIEW"}>{Object.entries(statusLabel).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label className="block"><span className="form-label">Catatan revisi (untuk status draf)</span><textarea className="form-control" name="reviewNote" maxLength={500} defaultValue={selected?.reviewNote ?? ""}/></label></>}
          <button className="btn btn-primary">{teacher ? "Ajukan review" : "Simpan materi"}</button>{selected?.status==="PUBLISHED"&&<Link className="btn btn-outline-primary ms-2" href={"/materi/" + selected.id}>Lihat materi</Link>}
        </form> : <p className="text-sm text-slate-600">Tidak ada topik kosong yang cocok. Cari topik lain{teacher ? " atau hubungi admin untuk menambahkan topik." : " atau tambahkan topik pada Data master."}</p>}
        {selected && <div className="mt-6 rounded-lg border bg-slate-50 p-4"><h3 className="font-bold">Pratinjau materi tersimpan</h3><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7"><MathText text={selected.content}/></p><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7"><MathText text={selected.example}/></p></div>}
      </section>
    </div>
  </div>;
}
