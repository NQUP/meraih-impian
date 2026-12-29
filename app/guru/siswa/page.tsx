import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export default async function AssignedStudents(){
 const teacher=await requireUser();if(teacher.role!=="TEACHER")redirect("/dashboard");
 const assignments=await prisma.teacherAssignment.findMany({where:{teacherId:teacher.id,student:{role:"STUDENT",disabledAt:null}},select:{student:{select:{id:true,name:true,class:{select:{name:true}}}}},orderBy:{createdAt:"desc"},take:250});
 const summary=await prisma.quizAttempt.groupBy({by:["userId"],where:{status:"COMPLETED",userId:{in:assignments.map(a=>a.student.id)},OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:new Date()}}}]},_count:{_all:true},_avg:{score:true}});
 return <div className="mx-auto max-w-5xl px-5 py-9"><Link href="/guru" className="font-bold text-teal-800">← Ruang guru</Link><h1 className="mt-4 text-3xl font-bold">Perkembangan siswa bimbingan</h1><p className="my-4 text-slate-500">Hanya siswa yang ditugaskan admin ditampilkan.</p><div className="grid gap-4 md:grid-cols-2">{assignments.map(({student:s})=>{const result=summary.find(r=>r.userId===s.id);return <article key={s.id} className="rounded-lg border bg-white p-5"><h2 className="font-bold">{s.name}</h2><p className="text-sm text-slate-500">{s.class?.name??"Kelas belum dipilih"}</p><div className="mt-5 flex gap-6"><div><p className="text-sm text-slate-500">Selesai</p><strong className="text-2xl">{result?._count._all??0}</strong></div><div><p className="text-sm text-slate-500">Rata-rata</p><strong className="text-2xl">{Math.round(result?._avg.score??0)}</strong></div></div></article>})}</div>{!assignments.length&&<p className="rounded-lg border p-6 text-slate-500">Belum ada siswa bimbingan. Hubungi admin.</p>}</div>
}
