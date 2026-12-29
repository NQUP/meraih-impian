import { BrandLockup } from "@/components/brand-logo";
import Link from "next/link";
import { loginAction } from "@/app/actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <section className="flex min-h-[65vh] items-center justify-center bg-slate-50 px-5 py-12">
    <div className="relative w-full max-w-md rounded-lg border border-slate-200 bg-white p-6  sm:p-8">
      <Link href="/" className="mb-5 flex w-fit"><BrandLockup /></Link>
      <p className="text-sm font-semibold text-blue-600">Selamat datang kembali</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">Masuk ke akun</h1>
      <p className="mt-3 text-sm leading-6 text-slate-500">Lanjutkan latihan dan pantau perkembanganmu.</p>
      {error && <p className="alert alert-danger mt-4 text-sm" role="alert">{error}</p>}
      <form className="mt-7 space-y-5" action={loginAction}>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="email">Email</label>
          <input className="form-control w-full" id="email" type="email" name="email" placeholder="nama@email.com" autoComplete="email" required />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="password">Kata sandi</label>
          <input className="form-control w-full" id="password" type="password" name="password" placeholder="Kata sandi" autoComplete="current-password" required />
        </div>
        <button className="btn btn-primary w-full" type="submit">Masuk</button>
      <Link href="/lupa-password" className="mt-2 block text-sm font-semibold text-blue-700">Lupa kata sandi?</Link></form>
      <p className="mt-6 text-center text-sm text-slate-500">Belum punya akun? <Link className="font-semibold text-blue-600 hover:text-blue-700" href="/registrasi">Daftar sebagai siswa</Link>.</p>
    </div>
  </section>;
}

