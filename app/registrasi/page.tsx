import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
import { AuthLayout } from "@/components/auth-layout";
import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";
import { registerAction } from "@/app/actions";
import { prisma } from "@/lib/prisma";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, levels, classes] = await Promise.all([searchParams, prisma.educationLevel.findMany({ orderBy: { sortOrder: "asc" } }), prisma.class.findMany({ include: { educationLevel: true }, orderBy: [{ educationLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }] })]);
  
  return <AuthLayout>
      <Link href="/" className="mb-5 flex w-fit"><BrandLogo /></Link>
      
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Buat akun siswa</h1>
      <p className="mt-3 text-sm leading-6 text-slate-500">Gratis untuk mulai menjelajahi bank soal dan latihan.</p>
      {error && <p className="alert alert-danger mt-4 text-sm" role="alert">{error}</p>}
      <MutationForm className="mt-7 space-y-4" action={registerAction}>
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
        <SubmitButton className="btn btn-primary btn-lg w-full" pendingText="Membuat akun…">Buat akun</SubmitButton>
      </MutationForm>
      <p className="mt-6 text-center text-sm text-slate-500">Sudah punya akun? <Link className="font-semibold text-teal-700 hover:text-teal-800" href="/login">Masuk di sini</Link>.</p>
  </AuthLayout>;
}

