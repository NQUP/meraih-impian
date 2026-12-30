import {MutationForm} from "@/components/mutation-form";
import Link from "next/link";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {PageNav} from "@/components/workspace-controls";
import {SubmitButton} from "@/components/submit-button";
import {dateWib,pageNumber} from "@/lib/guided-learning";
import {openNotification,markAllRead} from "./actions";
export default async function Notifications({searchParams}:{searchParams:Promise<{page?:string;status?:string}>}){
 const user=await requireUser(),p=await searchParams,page=pageNumber(p.page),limit=25,unread=p.status==="unread";
 const where={userId:user.id,...(unread?{readAt:null}:{})};
 const [rows,total,count]=await Promise.all([prisma.notification.findMany({where,orderBy:[{createdAt:"desc"},{id:"desc"}],skip:(page-1)*limit,take:limit}),prisma.notification.count({where}),prisma.notification.count({where:{userId:user.id,readAt:null}})]);
 return <div className="dashboard-page max-w-4xl"><DashboardHeading title="Notifikasi" description={count?count+" pemberitahuan belum dibaca":"Semua pemberitahuan sudah dibaca"} actions={count>0&&<MutationForm action={markAllRead}><SubmitButton className="btn btn-outline-secondary btn-sm">Tandai semua dibaca</SubmitButton></MutationForm>}/>
 <section className="dashboard-panel"><nav className="nav nav-pills mb-4 gap-2"><Link href="/notifikasi" className={"nav-link "+(!unread?"active":"")}>Semua</Link><Link href="/notifikasi?status=unread" className={"nav-link "+(unread?"active":"")}>Belum dibaca</Link></nav>
 <div className="dashboard-list">{rows.map(n=><MutationForm key={n.id} action={openNotification}><input type="hidden" name="id" value={n.id}/><SubmitButton className="dashboard-list-row w-full text-left" pendingText="Memproses…" keepContent><div className="min-w-0"><p className="flex flex-wrap items-center gap-2 font-semibold break-words">{!n.readAt&&<span className="inline-block size-2 rounded-full bg-teal-700" aria-label="Belum dibaca"/>}{n.title}</p><p className="mt-1 text-sm text-slate-600 break-words">{n.body}</p><p className="mt-1 text-xs text-slate-500">{dateWib(n.createdAt)}</p></div><i className="fa-solid fa-chevron-right text-teal-800" aria-hidden="true"/></SubmitButton></MutationForm>)}</div>
 {!rows.length&&<DashboardEmpty title={unread?"Tidak ada notifikasi baru":"Belum ada notifikasi"} description="Informasi tugas dan review konten akan muncul di sini."/>}<PageNav page={page} total={total} limit={limit} href={n=>"/notifikasi?"+new URLSearchParams({page:String(n),status:unread?"unread":"all"})}/></section></div>;
}
