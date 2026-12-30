import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {PageNav} from "@/components/workspace-controls";
import {cleanQuery,pageNumber,dateWib} from "@/lib/guided-learning";
const labels:Record<string,string>={QUESTION_CREATE:"Tambah soal",QUESTION_UPDATE:"Edit soal",QUESTION_IMPORT:"Impor soal",QUESTION_REVISION:"Revisi soal",QUESTION_PUBLISH:"Terbitkan soal",QUIZ_SAVE:"Simpan paket",UPDATEQUIZSTATUS:"Ubah status paket",USER_UPDATE:"Edit pengguna",USER_ROLE:"Ubah peran",USER_DISABLE:"Nonaktifkan pengguna",USER_ENABLE:"Aktifkan pengguna",ASSIGNMENT_CREATE:"Tambahkan siswa bimbingan",ASSIGNMENT_REMOVE:"Hapus penugasan siswa",MATERIAL_SAVE:"Simpan materi",CREATELEVEL:"Tambah jenjang",UPDATELEVEL:"Edit jenjang",CREATECLASS:"Tambah kelas",UPDATECLASS:"Edit kelas",CREATESUBJECT:"Tambah pelajaran",UPDATESUBJECT:"Edit pelajaran",CREATETOPIC:"Tambah topik",UPDATETOPIC:"Edit topik"};
export default async function AuditPage({searchParams}:{searchParams:Promise<{q?:string;page?:string}>}){
 await requireAdmin();const p=await searchParams,q=cleanQuery(p.q),limit=25;
 const actions=await prisma.auditLog.findMany({select:{action:true},distinct:["action"],orderBy:{action:"asc"}});
 const matching=actions.filter(a=>(labels[a.action]??a.action).toLowerCase().includes(q.toLowerCase())).map(a=>a.action);
 const where=q?{action:{in:matching}}:{};
 const total=await prisma.auditLog.count({where}),page=Math.min(pageNumber(p.page),Math.max(1,Math.ceil(total/limit)));
 const logs=await prisma.auditLog.findMany({where,orderBy:[{createdAt:"desc"},{id:"desc"}],skip:(page-1)*limit,take:limit});
 const actors=await prisma.user.findMany({where:{id:{in:[...new Set(logs.map(x=>x.actorId))]}},select:{id:true,name:true,email:true}});
 const lookup=new Map(actors.map(a=>[a.id,a]));
 return <div className="dashboard-page"><DashboardHeading title="Audit aktivitas" description="Riwayat perubahan yang dilakukan pengguna pada sistem."/><section className="dashboard-panel"><FilterForm action="" className="workspace-filter"><label className="workspace-filter-search"><span className="form-label">Cari tindakan</span><input className="form-control" name="q" placeholder="Contoh: impor, revisi, pengguna" defaultValue={q}/></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Cari</SubmitButton>{q&&<Link href="/admin/audit" className="btn btn-outline-secondary">Reset</Link>}</div></FilterForm>
 {logs.length?<div className="overflow-x-auto"><table className="table workspace-list-table table-hover align-middle mb-0 text-sm"><thead><tr><th>Tindakan</th><th>Pengguna</th><th>Referensi</th><th>Waktu</th></tr></thead><tbody>{logs.map(l=>{const actor=lookup.get(l.actorId);return <tr key={l.id}><td data-label="Tindakan" className="font-semibold">{labels[l.action]??l.action.toLowerCase().replaceAll("_"," ")}</td><td data-label="Pengguna">{actor?<>{actor.name}<p className="text-xs text-slate-500 break-all">{actor.email}</p></>:<span className="text-slate-500">Tidak tersedia</span>}</td><td data-label="Referensi" className="text-xs text-slate-500 max-w-44 break-all">{l.resourceId??"—"}</td><td data-label="Waktu" className="text-xs">{dateWib(l.createdAt)}</td></tr>})}</tbody></table></div>:<DashboardEmpty title="Tidak ada catatan aktivitas"/>}
 <PageNav page={page} total={total} limit={limit} href={n=>"/admin/audit?"+new URLSearchParams({q,page:String(n)})}/></section></div>;
}
