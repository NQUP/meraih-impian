import { BrandLockup } from "@/components/brand-logo";
import Link from "next/link";
import { registerAction } from "@/app/actions";
import { prisma } from "@/lib/prisma";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, levels, classes] = await Promise.all([searchParams, prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }), prisma.class.findMany({ include: { educationLevel: true }, orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }] })]);
  const fieldClassName = "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition duration-200 hover:border-slate-300 focus:-translate-y-0.5 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";
  return <section className="relative isolate flex min-h-[65vh] items-center justify-center overflow-hidden bg-gradient-to-b from-slate-50 to-blue-50/40 px-5 py-12">
    <span aria-hidden="true" className="animate-float-soft pointer-events-none absolute -left-12 top-16 size-40 rounded-full bg-blue-200/30 blur-2xl" />
    <span aria-hidden="true" className="animate-float-soft pointer-events-none absolute -right-10 bottom-10 size-48 rounded-full bg-indigo-200/30 blur-3xl [animation-delay:1.5s]" />
    <div className="animate-rise-in relative w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-lg shadow-slate-200/60 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-8">
      <Link href="/" className="mb-5 flex w-fit"><BrandLockup /></Link>
      <p className="text-sm font-semibold text-blue-600">Mulai belajar</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Buat akun siswa.</h1>
      <p className="mt-3 text-sm leading-6 text-slate-500">Gratis untuk mulai menjelajahi bank soal dan latihan.</p>
      {error && <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{error}</p>}
      <form className="form-stagger mt-7 space-y-4" action={registerAction}>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="name">Nama lengkap</label>
          <input className={fieldClassName} id="name" name="name" autoComplete="name" required />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="email">Email</label>
          <input className={fieldClassName} id="email" type="email" name="email" autoComplete="email" required />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="password">Kata sandi</label>
          <input className={fieldClassName} id="password" type="password" name="password" minLength={8} autoComplete="new-password" required />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="educationLevelId">Jenjang <span className="font-normal text-slate-400">(opsional)</span></label>
          <select className={fieldClassName} id="educationLevelId" name="educationLevelId"><option value="">Pilih nanti</option>{levels.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}</select>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="classId">Kelas <span className="font-normal text-slate-400">(opsional)</span></label>
          <select className={fieldClassName} id="classId" name="classId"><option value="">Pilih nanti</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.educationLevel.name} - {item.name}</option>)}</select>
        </div>
        <button className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md active:translate-y-0 active:scale-[.99] focus:outline-none focus:ring-4 focus:ring-blue-200" type="submit">Buat akun</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">Sudah punya akun? <Link className="font-semibold text-blue-600 hover:text-blue-700" href="/login">Masuk di sini</Link>.</p>
    </div>
  </section>;
}

