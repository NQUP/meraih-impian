import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { prisma } from "@/lib/prisma";

export default async function ClassesPage({ searchParams }: { searchParams: Promise<{ level?: string }> }) {
  const { level } = await searchParams;
  const [levels, classes] = await Promise.all([
    prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.class.findMany({
      where: level ? { educationLevelId: level } : undefined,
      include: { educationLevel: true, _count: { select: { subjects: true } } },
      orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    }),
  ]);
  return <>
    <PageIntro eyebrow="Peta belajar" title="Daftar kelas" description="Pilih kelas untuk menampilkan mata pelajaran dan latihan yang sesuai." />
    <section className="content-section"><div className="shell">
      <form className="filters" action="/kelas">
        <div className="field"><label htmlFor="level-filter">Filter jenjang</label><select className="form-select" id="level-filter" name="level" defaultValue={level ?? ""}>
          <option value="">Semua jenjang</option>
          {levels.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></div>
        <button className="btn btn-primary w-fit" type="submit">Terapkan filter</button>
        <Link className="btn btn-outline-secondary w-fit" href="/mata-pelajaran">Lihat mata pelajaran</Link>
      </form>
      <div className="grid list-grid three">
        {classes.length ? classes.map((item) => <Link className="card card-link" href={`/mata-pelajaran?class=${item.id}`} key={item.id}>
          <span className="tag">{item.educationLevel.name}</span>
          <h3>{item.name}</h3>
          <p>{item._count.subjects} mata pelajaran terhubung.</p>
        </Link>) : <div className="empty">Belum ada kelas untuk jenjang ini.</div>}
      </div>
    </div></section>
  </>;
}
