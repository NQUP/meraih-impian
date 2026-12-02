import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { prisma } from "@/lib/prisma";

export default async function TopicsPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const { subject } = await searchParams;
  const topics = await prisma.topic.findMany({ where: subject ? { subjectId: subject } : undefined, include: { subject: true, _count: { select: { questions: true, quizzes: true } } }, orderBy: { name: "asc" } });
  return <><PageIntro eyebrow="Peta belajar" title="Materi dan topik" description="Belajar lebih fokus dengan memilih pokok bahasan yang ingin kamu kuasai." /><section className="content-section"><div className="shell"><div className="grid list-grid three">{topics.length ? topics.map((topic) => <Link className="card card-link" href={`/bank-soal?topic=${topic.id}`} key={topic.id}><div className="card-top"><span className="tag">{topic.subject.name}</span><span>?</span></div><h3>{topic.name}</h3><p>{topic._count.questions} soal · {topic._count.quizzes} latihan tersedia.</p></Link>) : <div className="empty">Belum ada topik untuk dipilih.</div>}</div></div></section></>;
}

