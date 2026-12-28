import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FavoriteButton } from "@/components/favorite-button";

export default async function FavoritesPage() {
  const session = await requireUser();
  const favorites = await prisma.favorite.findMany({ where: { userId: session.id,question:{status:"PUBLISHED"} }, include: { question: { include: { subject: true, topic: true } } }, orderBy: { createdAt: "desc" } });
  return <div className="mx-auto w-full max-w-7xl px-5 py-8 lg:px-10"><p className="text-xs text-slate-400">Ruang belajar / Favorit</p><h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900">Soal favorit</h1><p className="mt-2 text-sm text-slate-500">Kumpulan soal yang ingin kamu pelajari lagi.</p><div className="mt-8 grid gap-4 md:grid-cols-2">{favorites.length ? favorites.map((favorite) => <article key={favorite.id} className="rounded-xl border border-slate-200 bg-white p-5"><div className="flex items-start justify-between gap-4"><span className="rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-600">{favorite.question.subject.name}</span><FavoriteButton questionId={favorite.questionId} initiallyFavorite /></div><h2 className="mt-4 text-sm font-semibold leading-6 text-slate-800">{favorite.question.content.replace("[DATA DEMONSTRASI] ", "")}</h2><p className="mt-3 text-xs text-slate-400">{favorite.question.topic?.name ?? "Materi pilihan"}</p></article>) : <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 md:col-span-2">Belum ada soal favorit. Temukan soal menarik melalui <Link href="/bank-soal" className="font-semibold text-blue-600">Bank Soal</Link>.</div>}</div></div>;
}
