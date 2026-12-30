import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
import { BrandLockup } from "@/components/brand-logo";
import { resetPassword } from "@/app/account-actions";
import Link from "next/link";
export default async function Reset({searchParams}:{searchParams:Promise<{token?:string}>}){
 const {token}=await searchParams;
 return <section className="mx-auto my-20 max-w-md rounded-lg border border-slate-200 bg-white p-8"><BrandLockup className="mb-5" /><h1 className="text-2xl font-bold">Atur kata sandi baru</h1>{token&&/^[A-Za-z0-9_-]{43}$/.test(token)?<MutationForm action={resetPassword} className="mt-6 space-y-4"><input type="hidden" name="token" value={token}/><label className="field">Kata sandi baru<input className="form-control" name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required/></label><SubmitButton className="btn btn-primary w-full" pendingText="Menyimpan…">Simpan kata sandi</SubmitButton></MutationForm>:<Link className="mt-4 block text-teal-800" href="/lupa-password">Minta tautan pemulihan baru</Link>}</section>
}
