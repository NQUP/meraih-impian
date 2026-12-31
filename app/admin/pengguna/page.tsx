import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {Feedback,PageNav,StatusBadge} from "@/components/workspace-controls";
import {cleanQuery,pageNumber} from "@/lib/guided-learning";
const roles={ADMIN:"Admin",TEACHER:"Guru",STUDENT:"Siswa"};
export default async function UsersPage({searchParams}:{searchParams:Promise<{q?:string;page?:string;role?:string;status?:string;message?:string;error?:string}>}){
 await requireAdmin();const p=await searchParams,q=cleanQuery(p.q),role=z.enum(["ADMIN","TEACHER","STUDENT"]).safeParse(p.role),status=p.status==="active"||p.status==="disabled"?p.status:"",limit=25;
 const where:Prisma.UserWhereInput={...(q?{OR:[{name:{contains:q,mode:"insensitive"}},{email:{contains:q,mode:"insensitive"}}]}:{}),...(role.success?{role:role.data}:{}),...(status?{disabledAt:status==="active"?null:{not:null}}:{})};
 const total=await prisma.user.count({where}),page=Math.min(pageNumber(p.page),Math.max(1,Math.ceil(total/limit)));
 const users=await prisma.user.findMany({where,select:{id:true,name:true,email:true,role:true,disabledAt:true,educationLevel:{select:{name:true}}},orderBy:[{createdAt:"desc"},{id:"desc"}],skip:(page-1)*limit,take:limit});
 return <div className="dashboard-page"><DashboardHeading title="Pengguna" description="Kelola akun, peran dan penugasan siswa bimbingan." actions={<><Link className="btn btn-outline-primary btn-sm" href="/admin/pengguna/impor">Impor Excel</Link><Link className="btn btn-primary btn-sm" href="/admin/pengguna/baru">+ Tambah pengguna</Link></>}/><Feedback error={p.error} message={p.message}/>
 <section className="dashboard-panel"><FilterForm action="" className="workspace-filter"><label className="workspace-filter-search"><span className="form-label">Cari pengguna</span><input className="form-control" name="q" defaultValue={q} placeholder="Nama atau email"/></label><label><span className="form-label">Peran</span><select className="form-select" name="role" defaultValue={role.success?role.data:""}><option value="">Semua peran</option>{Object.entries(roles).map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label><label><span className="form-label">Status akun</span><select className="form-select" name="status" defaultValue={status}><option value="">Semua status</option><option value="active">Aktif</option><option value="disabled">Nonaktif</option></select></label><div className="workspace-filter-actions"><SubmitButton className="btn btn-primary" pendingText="Memuat hasil…">Filter</SubmitButton>{(q||role.success||status)&&<Link href="/admin/pengguna" className="btn btn-outline-secondary">Reset</Link>}</div></FilterForm>
 {users.length?<div className="overflow-x-auto"><table className="table workspace-list-table table-hover align-middle mb-0 text-sm"><thead><tr><th>Pengguna</th><th>Peran</th><th>Status</th><th>Jenjang</th><th>Aksi</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td data-label="Pengguna" className="min-w-[170px]"><strong>{u.name}</strong><p className="mt-1 text-xs text-slate-500 break-all">{u.email}</p></td><td data-label="Peran">{roles[u.role]}</td><td data-label="Status"><StatusBadge status={u.disabledAt?"DISABLED":"ACTIVE"}/></td><td data-label="Jenjang">{u.educationLevel?.name??"—"}</td><td data-label="Aksi"><Link href={"/admin/pengguna/"+u.id} className="btn btn-outline-primary btn-sm">Edit</Link></td></tr>)}</tbody></table></div>:<DashboardEmpty title="Pengguna tidak ditemukan" action={<Link className="btn btn-outline-primary btn-sm" href="/admin/pengguna">Hapus filter</Link>}/>}
 <PageNav page={page} total={total} limit={limit} href={n=>"/admin/pengguna?"+new URLSearchParams({q,role:role.success?role.data:"",status,page:String(n)})}/></section></div>;
}
