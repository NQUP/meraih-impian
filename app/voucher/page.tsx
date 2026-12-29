import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { redeemVoucher } from "./actions";
export default async function VoucherPage({searchParams}:{searchParams:Promise<{error?:string}>}){
 await requireUser(); const p=await searchParams;
 return <div className="mx-auto max-w-lg px-5 py-14"><section className="rounded-lg bg-white border p-7"><h1 className="text-2xl font-bold">Tukar voucher premium</h1><p className="mt-3 text-slate-500">Masukkan kode akses dari admin. Tidak ada pembayaran di halaman ini.</p>{p.error&&<p role="alert" className="my-4 bg-red-50 p-3 text-red-700 rounded-lg">{p.error}</p>}<form className="mt-6 form-grid" action={redeemVoucher}><label className="field field-wide"><span>Kode voucher</span><input className="form-control" name="code" required minLength={12} maxLength={64} autoComplete="off"/></label><button className="btn btn-primary w-fit">Tukar voucher</button></form><Link href="/bank-soal" className="mt-5 inline-block text-teal-800">Kembali ke bank soal</Link></section></div>
}
