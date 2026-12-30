import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
import { AuthLayout } from "@/components/auth-layout";
import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";
import { loginAction } from "@/app/actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <AuthLayout>
      <Link href="/" className="mb-5 flex w-fit"><BrandLogo /></Link>
      
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Masuk ke akun</h1>
      <p className="mt-3 text-sm leading-6 text-slate-500">Masukkan email dan kata sandi untuk melanjutkan.</p>
      {error && <p className="alert alert-danger mt-4 text-sm" role="alert">{error}</p>}
      <MutationForm className="mt-6 space-y-5" action={loginAction}>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="email">Email</label>
          <input className="form-control form-control-lg w-full" id="email" type="email" name="email" placeholder="nama@email.com" autoComplete="email" required />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3"><label className="block text-sm font-medium text-slate-700" htmlFor="password">Kata sandi</label><Link href="/lupa-password" className="text-sm font-semibold text-teal-800">Lupa kata sandi?</Link></div>
          <input className="form-control form-control-lg w-full" id="password" type="password" name="password" placeholder="Kata sandi" autoComplete="current-password" required />
        </div>
        <SubmitButton className="btn btn-primary btn-lg w-full" pendingText="Masuk…">Masuk</SubmitButton>
      </MutationForm>
      <p className="mt-6 text-center text-sm text-slate-500">Belum punya akun? <Link className="font-semibold text-teal-700 hover:text-teal-800" href="/registrasi">Daftar sebagai siswa</Link>.</p>
  </AuthLayout>;
}

