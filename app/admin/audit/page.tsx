import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export default async function AuditPage(){
 await requireAdmin();const logs=await prisma.auditLog.findMany({orderBy:{createdAt:"desc"},take:100});
 return <div className="mx-auto max-w-6xl px-5 py-9"><h1 className="text-3xl font-bold">Audit aktivitas</h1><p className="mt-2 text-sm text-slate-500">100 catatan tindakan admin terbaru.</p><div className="mt-6 overflow-auto rounded-lg border border-slate-200 bg-white"><table className="table table-hover align-middle mb-0 w-full text-left text-sm"><thead className="bg-slate-50"><tr>{["Tindakan","Aktor","Objek","Waktu"].map(x=><th className="p-4" key={x}>{x}</th>)}</tr></thead><tbody>{logs.map(l=><tr className="border-t" key={l.id}><td className="p-4 font-semibold">{l.action}</td><td className="p-4 text-xs">{l.actorId}</td><td className="p-4">{l.resourceId??"—"}</td><td className="p-4">{l.createdAt.toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})}</td></tr>)}</tbody></table>{!logs.length&&<p className="p-5 text-slate-500">Belum ada tindakan yang dicatat.</p>}</div></div>
}
