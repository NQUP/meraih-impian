import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MathText } from "@/components/math-text";
import { DashboardEmpty, DashboardHeading, DashboardPanel, MetricGrid } from "@/components/dashboard-ui";

const statusLabels = {
  DRAFT: { label: "Draf", style: "bg-slate-100 text-slate-600" },
  REVIEW: { label: "Menunggu review", style: "bg-amber-50 text-amber-800" },
  PUBLISHED: { label: "Terbit", style: "bg-emerald-50 text-emerald-700" },
} as const;

export default async function TeacherDashboard({searchParams}:{searchParams:Promise<{message?:string;error?:string;edit?:string}>}){
  const teacher=await requireUser();
  if(teacher.role==="ADMIN") redirect("/admin");
  if(teacher.role!=="TEACHER") redirect("/dashboard");

  // Preserve direct links from the previous combined teacher/editor page.
  const params=await searchParams;
  if(params.edit||params.message||params.error){
    const query=new URLSearchParams();
    if(params.edit)query.set("edit",params.edit);
    if(params.message)query.set("message",params.message);
    if(params.error)query.set("error",params.error);
    redirect("/guru/soal?"+query.toString());
  }

  const author={createdById:teacher.id};
  const assigned={teacherId:teacher.id,student:{role:"STUDENT" as const,disabledAt:null}};
  const [questionCount,reviewCount,publishedCount,packageCount,studentCount,recentQuestions,students]=await Promise.all([
    prisma.question.count({where:author}),
    prisma.question.count({where:{...author,status:"REVIEW"}}),
    prisma.question.count({where:{...author,status:"PUBLISHED"}}),
    prisma.quiz.count({where:author}),
    prisma.teacherAssignment.count({where:assigned}),
    prisma.question.findMany({where:author,select:{id:true,code:true,content:true,status:true,subject:{select:{name:true}},updatedAt:true},orderBy:{updatedAt:"desc"},take:5}),
    prisma.teacherAssignment.findMany({where:assigned,select:{student:{select:{id:true,name:true,class:{select:{name:true}}}}},orderBy:{createdAt:"desc"},take:5}),
  ]);
  const results=students.length?await prisma.quizAttempt.groupBy({
    by:["userId"],where:{userId:{in:students.map(a=>a.student.id)},status:"COMPLETED",OR:[{ranked:false},{quiz:{endsAt:null}},{quiz:{endsAt:{lte:new Date()}}}]},
    _count:{_all:true},_avg:{score:true},
  }):[];
  return <div className="dashboard-page">
    <DashboardHeading title={`Selamat datang, ${teacher.name.split(" ")[0]}!`} description="Pantau soal yang diajukan dan siswa bimbingan." actions={<>
      <Link href="/guru/impor" className="btn btn-outline-primary btn-sm"><i className="fa-solid fa-file-import mr-2" aria-hidden="true"/>Impor Excel</Link>
      <Link href="/guru/soal/baru" className="btn btn-primary btn-sm"><i className="fa-solid fa-plus mr-2" aria-hidden="true"/>Buat soal</Link>
    </>}/>
    <MetricGrid label="Ringkasan aktivitas guru" items={[
      {label:"Total soal",value:questionCount,detail:`${publishedCount} soal terbit`,icon:"fa-book-open",href:"/guru/soal"},
      {label:"Menunggu review",value:reviewCount,detail:"Diajukan ke admin",icon:"fa-clock",href:"/guru/soal"},
      {label:"Paket latihan",value:packageCount,detail:"Paket yang kamu susun",icon:"fa-layer-group",href:"/guru/paket"},
      {label:"Siswa bimbingan",value:studentCount,detail:"Ditugaskan oleh admin",icon:"fa-users",href:"/guru/siswa"},
    ]}/>
    <div className="dashboard-start mt-4"><div><h2>Kelola pembelajaran</h2><p>Buat kelompok kelas dan tugaskan paket latihan yang sudah terbit.</p></div><div className="flex flex-wrap gap-2"><Link className="btn btn-outline-primary btn-sm" href="/guru/kelas">Kelas bimbingan</Link><Link className="btn btn-primary btn-sm" href="/guru/tugas/baru">Buat tugas</Link></div></div><div className="dashboard-split mt-5">
      <DashboardPanel title="Soal terbaru" description="Status pengajuan dan penerbitan" action={<Link href="/guru/soal" className="btn btn-outline-primary btn-sm">Lihat semua</Link>}>
        {recentQuestions.length?<div className="dashboard-list">{recentQuestions.map(q=><article className="dashboard-list-row items-start" key={q.id}><div className="min-w-0"><p className="text-xs text-slate-500">{q.code} · {q.subject.name}</p><p className="mt-1 line-clamp-2 break-words text-sm"><MathText text={q.content}/></p>{q.status!=="PUBLISHED"&&<Link className="mt-2 inline-block text-xs font-semibold text-teal-800" href={`/guru/soal?edit=${q.id}`}>Edit soal</Link>}</div><span className={`badge ${statusLabels[q.status].style}`}>{statusLabels[q.status].label}</span></article>)}</div>:<DashboardEmpty title="Belum ada soal" description="Tambahkan soal atau unggah dari Excel." action={<Link className="btn btn-primary btn-sm" href="/guru/soal/baru">Buat soal pertama</Link>}/>}
      </DashboardPanel>
      <DashboardPanel title="Siswa bimbingan" description="Perkembangan siswa yang ditugaskan" action={<Link href="/guru/kelas" className="btn btn-outline-primary btn-sm">Kelola kelas</Link>}>
        {students.length?<div className="dashboard-list">{students.map(({student:s})=>{
          const result=results.find(r=>r.userId===s.id);
          return <article key={s.id} className="dashboard-list-row"><div className="min-w-0"><p className="truncate font-semibold">{s.name}</p><p className="mt-1 text-xs text-slate-500">{s.class?.name??"Belum ada kelas"} · {result?._count._all??0} latihan</p></div><div className="shrink-0 text-right"><strong className="text-lg text-teal-800">{result?._avg.score!=null?Math.round(result._avg.score):"—"}</strong><p className="text-xs text-slate-500">Rata-rata</p></div></article>
        })}</div>:<DashboardEmpty title="Belum ada siswa" description="Siswa akan muncul setelah ditugaskan oleh admin."/>}
      </DashboardPanel>
    </div>
  </div>;
}
