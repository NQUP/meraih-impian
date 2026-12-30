import {MutationForm} from "@/components/mutation-form";
import {SubmitButton} from "@/components/submit-button";
import { BrandLockup } from "@/components/brand-logo";
import { verifyEmail } from "@/app/account-actions";
import Link from "next/link";
export default async function Verify({searchParams}:{searchParams:Promise<{token?:string;success?:string;error?:string}>}){
 const {token,success,error}=await searchParams;
 return <section className="mx-auto my-20 max-w-md rounded-lg border border-slate-200 bg-white p-8"><BrandLockup className="mb-5" /><h1 className="text-2xl font-bold">Verifikasi email</h1>{success?<p className="mt-4 text-emerald-700">Email berhasil diverifikasi.</p>:error?<p className="mt-4 text-red-700">Tautan tidak valid atau kedaluwarsa.</p>:token?<MutationForm action={verifyEmail} className="mt-5"><input type="hidden" name="token" value={token}/><SubmitButton className="btn btn-primary w-fit" pendingText="Memverifikasi…">Verifikasi email saya</SubmitButton></MutationForm>:<p className="mt-4">Minta tautan verifikasi melalui profil.</p>}<Link className="mt-5 block text-teal-800" href="/profil">Buka profil</Link></section>
}
