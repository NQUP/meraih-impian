import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { prisma } from "@/lib/prisma";

export default async function SubjectsPage({ searchParams }: { searchParams: Promise<{ class?: string; level?: string }> }) {
  const { class: classId, level } = await searchParams;
  const subjects = await prisma.subject.findMany({ where: { ...(classId ? { classId } : {}), ...(level ? { educationLevelId: level } : {}) }, include: { educationLevel: true, class: true, _count: { select: { topics: true, quizzes: true } } }, orderBy: { name: "asc" } });
  return <><PageIntro eyebrow="Peta belajar" title="Mata pelajaran" description="Pilih mata pelajaran untuk menemukan topik dan paket latihan yang tersedia." /><section className="content-section"><div className="shell"><div className="grid list-grid three">{subjects.length ? subjects.map((subject) => <Link className="card card-link" href={`/topik?subject=${subject.id}`} key={subject.id}><div className="card-top"><span className="tag">{subject.educationLevel.name}{subject.class ? ` · ${subject.class.name}` : ""}</span><span>?</span></div><h3>{subject.name}</h3><p>{subject._count.topics} topik · {subject._count.quizzes} latihan tersedia.</p></Link>) : <div className="empty">Belum ada mata pelajaran untuk filter ini.</div>}</div></div></section></>;
}

