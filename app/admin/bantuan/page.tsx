import Link from "next/link";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {FormModal} from "@/components/form-modal";
import {DashboardHeading,DashboardPanel,DashboardEmpty} from "@/components/dashboard-ui";
import {PageNav} from "@/components/workspace-controls";
import {pageNumber,dateWib} from "@/lib/guided-learning";
import {resolveSupport} from "@/app/bantuan/actions";
export default async function SupportAdmin({searchParams}:{searchParams:Promise<{status?:string;page?:string}>}){
 await requireAdmin();const p=await searchParams,done=p.status==="done",page=pageNumber(p.page),where={resolvedAt:done?{not:null}:null};
 const [total,tickets]=await Promise.all([prisma.supportTicket.count({where}),prisma.supportTicket.findMany({where,take:25,skip:(page-1)*25,orderBy:{createdAt:"desc"},include:{user:{select:{name:true,email:true}}}})]);
 return <div className="dashboard-page"><DashboardHeading title="Laporan bantuan" description="Baca dan tanggapi kendala pengguna."/><DashboardPanel title={done?"Sudah ditanggapi":"Menunggu tanggapan"}><nav className="nav nav-pills mb-3 gap-2"><Link className={"nav-link "+(!done?"active":"")} href="/admin/bantuan">Menunggu</Link><Link className={"nav-link "+(done?"active":"")} href="/admin/bantuan?status=done">Ditanggapi</Link></nav>{tickets.length?tickets.map(t=><article className="border-b py-4" key={t.id}><h3 className="font-semibold">{t.subject}</h3><p className="text-xs text-slate-500">{t.user.name} · {t.user.email} · {dateWib(t.createdAt)}</p><p className="mt-3 whitespace-pre-wrap text-sm">{t.message}</p>{t.resolution?<p className="alert alert-info whitespace-pre-wrap mt-2">{t.resolution}</p>:<div className="mt-3"><FormModal title="Tanggapi laporan" trigger="Tanggapi" action={resolveSupport} submitLabel="Kirim tanggapan"><input type="hidden" name="id" value={t.id}/><label><span className="form-label">Tanggapan</span><textarea className="form-control" name="resolution" required minLength={5} maxLength={2000} rows={5}/></label></FormModal></div>}</article>):<DashboardEmpty title="Tidak ada laporan pada daftar ini"/>}<PageNav page={page} total={total} limit={25} href={n=>"/admin/bantuan?"+new URLSearchParams({status:done?"done":"open",page:String(n)})}/></DashboardPanel></div>;
}
