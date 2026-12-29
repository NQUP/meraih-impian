import { BrandLockup } from "@/components/brand-logo";
import Link from "next/link";
import { registerAction } from "@/app/actions";
import { prisma } from "@/lib/prisma";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, levels, classes] = await Promise.all([searchParams, prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }), prisma.class.findMany({ include: { educationLevel: true }, orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }] })]);
  
  return <section className="flex min-h-[65vh] items-center justify-center bg-slate-50 px-5 py-12">
    <div className="relative w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6  sm:p-8">
      <Link href="/" className="mb-5 flex w-fit"><BrandLockup /></Link>
      <p className="text-sm font-semibold text-blue-600">Mulai belajar</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">Buat akun siswa</h1>
      <p className="mt-3 text-sm leading-6 text-slate-500">Gratis untuk mulai menjelajahi bank soal dan latihan.</p>
      {error && <p className="alert alert-danger mt-4 text-sm" role="alert">{error}</p>}
      <form className="mt-7 space-y-4" action={registerAction}>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="name">Nama lengkap</label>
          <input className="form-control" id="name" name="name" autoComplete="name" required />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="email">Email</label>
          <input className="form-control" id="email" type="email" name="email" autoComplete="email" required />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="password">Kata sandi</label>
          <input className="form-control" id="password" type="password" name="password" minLength={8} autoComplete="new-password" required />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="educationLevelId">Jenjang <span className="font-normal text-slate-400">(opsional)</span></label>
          <select className="form-select" id="educationLevelId" name="educationLevelId"><option value="">Pilih nanti</option>{levels.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}</select>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="classId">Kelas <span className="font-normal text-slate-400">(opsional)</span></label>
          <select className="form-select" id="classId" name="classId"><option value="">Pilih nanti</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.educationLevel.name} - {item.name}</option>)}</select>
        </div>
        <button className="btn btn-primary w-full" type="submit">Buat akun</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">Sudah punya akun? <Link className="font-semibold text-blue-600 hover:text-blue-700" href="/login">Masuk di sini</Link>.</p>
    </div>
  </section>;
}

