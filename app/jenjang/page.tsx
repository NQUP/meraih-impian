import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { prisma } from "@/lib/prisma";

export default async function LevelsPage() {
  const levels = await prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { classes: true, subjects: true } } } });
  return <><PageIntro eyebrow="Peta belajar" title="Jenjang pendidikan" description="Temukan konten belajar yang disusun sesuai tahapan pendidikanmu." /><section className="content-section"><div className="shell"><div className="grid list-grid three">{levels.map((level) => <Link className="card card-link" href={`/kelas?level=${level.id}`} key={level.id}><div className="card-top"><span className="tag">{level.name}</span><span>?</span></div><h3>{level.description ?? level.name}</h3><p>{level._count.classes} kelas dan {level._count.subjects} mata pelajaran tersedia.</p></Link>)}</div></div></section></>;
}

