import {SubmitButton} from "@/components/submit-button";
import {FilterForm} from "@/components/filter-form";
import Link from "next/link";
import {redirect} from "next/navigation";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {DashboardHeading,DashboardEmpty} from "@/components/dashboard-ui";
import {PageNav} from "@/components/workspace-controls";
import {pageNumber,cleanQuery} from "@/lib/guided-learning";
export default async function AssignedStudents({searchParams}:{searchParams:Promise<{q?:string;page?:string}>}){
 const teacher=await requireUser();if(teacher.role!=="TEACHER")redirect("/dashboard");
 const p=await searchParams,q=cleanQuery(p.q),page=pageNumber(p.page),limit=25;
 const where={teacherId:teacher.id,student:{role:"STUDENT" as const,disabledAt:null,...(q?{name:{contains:q,mode:"insensitive" as const}}:{})}};
 const [assignments,total]=await Promise.all([prisma.teacherAssignment.findMany({where,select:{student:{select:{id:true,name:true,class:{select:{name:true}}}}},orderBy:{student:{name:"asc"}},skip:(page-1)*limit,take:limit}),prisma.teacherAssignment.count({where})]);
 const summary=await prisma.quizAttempt.groupBy({by:["userId"],where:{status:"COMPLETED",userId:{in:assignments.map(a=>a.student.id)},OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:new Date()}}}]},_count:{_all:true},_avg:{score:true}});
 const results=new Map(summary.map(r=>[r.userId,r]));
 return <div className="dashboard-page"><DashboardHeading title="Siswa bimbingan" description="Hanya siswa yang ditugaskan admin ditampilkan." actions={<Link href="/guru/kelas" className="btn btn-primary btn-sm">Kelola kelas</Link>}/><section className="dashboard-panel"><FilterForm action="" className="flex gap-2 mb-4"><input className="form-control min-w-0 flex-1" name="q" aria-label="Cari siswa" placeholder="Cari nama siswa" defaultValue={q}/><SubmitButton className="btn btn-outline-primary" pendingText="Memuat hasil…">Cari</SubmitButton>{q&&<Link className="btn btn-outline-secondary" href="/guru/siswa">Reset</Link>}</FilterForm>
 {assignments.length?<div className="overflow-auto"><table className="table table-hover align-middle text-sm mb-0"><thead><tr><th>Nama</th><th>Kelas</th><th>Latihan selesai</th><th>Rata-rata</th><th>Aksi</th></tr></thead><tbody>{assignments.map(({student:s})=>{const r=results.get(s.id);return <tr key={s.id}><td className="font-semibold">{s.name}</td><td>{s.class?.name??"—"}</td><td>{r?._count._all??0}</td><td>{r?Math.round(r._avg.score??0):"—"}</td><td><Link href={"/guru/siswa/"+s.id} className="btn btn-outline-primary btn-sm">Detail</Link></td></tr>})}</tbody></table></div>:<DashboardEmpty title={q?"Siswa tidak ditemukan":"Belum ada siswa bimbingan"} description={q?"Coba nama lain.":"Hubungi admin untuk menugaskan siswa."}/>}<PageNav total={total} limit={limit} page={page} href={n=>"/guru/siswa?"+new URLSearchParams({q,page:String(n)})}/></section></div>;
}
