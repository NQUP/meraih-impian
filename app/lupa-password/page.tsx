import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
import { BrandLockup } from "@/components/brand-logo";
import Link from "next/link";
import { requestReset } from "@/app/account-actions";
import { emailConfigured } from "@/lib/account-email";
export default async function Forgot({searchParams}:{searchParams:Promise<{sent?:string;error?:string}>}){
 const p=await searchParams;
 return <section className="mx-auto my-20 max-w-md rounded-lg border border-slate-200 bg-white p-8"><BrandLockup className="mb-5" /><h1 className="text-2xl font-bold">Lupa kata sandi?</h1><p className="mt-3 text-sm text-slate-500">Masukkan email akun untuk menerima tautan pemulihan.</p>{!emailConfigured()?<p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm">Pemulihan lewat email belum tersedia. Hubungi pengelola.</p>:<MutationForm action={requestReset} className="mt-6 space-y-4"><label className="field">Email<input className="form-control" type="email" name="email" autoComplete="email" required/></label><SubmitButton className="btn btn-primary w-full" pendingText="Mengirim…">Kirim tautan</SubmitButton></MutationForm>}{p.sent&&<p className="mt-4 text-sm text-emerald-700">Jika akun terdaftar, permintaan tautan telah diproses.</p>}{p.error&&<p className="mt-4 text-sm text-red-700">Tautan tidak valid atau kedaluwarsa.</p>}<Link className="mt-5 block text-sm font-semibold text-teal-800" href="/login">Kembali ke login</Link></section>
}
