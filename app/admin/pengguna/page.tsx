import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
export default async function UsersPage({searchParams}:{searchParams:Promise<{q?:string;page?:string}>}){
 await requireAdmin();const {q,page:p}=await searchParams;const page=Number.isSafeInteger(Number(p))&&Number(p)>0?Math.min(Number(p),10000):1;
 const where:Prisma.UserWhereInput=q?{OR:[{name:{contains:q,mode:"insensitive"}},{email:{contains:q,mode:"insensitive"}}]}:{};
 const [users,total]=await Promise.all([prisma.user.findMany({where,select:{id:true,name:true,email:true,role:true,educationLevel:{select:{name:true}}},orderBy:{createdAt:"desc"},skip:(page-1)*25,take:25}),prisma.user.count({where})]);
 const href=(n:number)=>`?page=${n}&q=${encodeURIComponent(q??"")}`;
 return <div className="mx-auto max-w-6xl px-5 py-9"><div className="flex flex-wrap justify-between gap-3"><h1 className="text-3xl font-bold">Pengguna</h1><Link className="button" href="/admin/pengguna/baru">Tambah pengguna</Link></div><form className="search-form my-6"><input name="q" defaultValue={q} placeholder="Cari nama atau email"/><button className="button">Cari</button></form><div className="overflow-auto rounded-2xl border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr>{["Nama","Email","Role","Jenjang","Aksi"].map(h=><th key={h} className="p-4">{h}</th>)}</tr></thead><tbody>{users.map(u=><tr className="border-t border-slate-100" key={u.id}><td className="p-4 font-semibold">{u.name}</td><td className="p-4">{u.email}</td><td className="p-4">{u.role}</td><td className="p-4">{u.educationLevel?.name??"—"}</td><td className="p-4"><Link href={`/admin/pengguna/${u.id}`} className="font-bold text-indigo-700">Edit</Link></td></tr>)}</tbody></table>{!users.length&&<p className="p-5 text-slate-500">Tidak ada pengguna.</p>}</div><nav className="mt-4 flex gap-4">{page>1&&<Link href={href(page-1)}>← Sebelumnya</Link>}<span>Halaman {page} · {total} pengguna</span>{page*25<total&&<Link href={href(page+1)}>Selanjutnya →</Link>}</nav></div>
}
