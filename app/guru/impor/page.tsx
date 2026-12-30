import {getCurriculumScope,curriculumSubjectWhere} from "@/lib/teacher-curriculum";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ImportQuestionForm } from "@/components/import-question-form";
import { QuestionImportTools,QuestionExportTools } from "@/components/question-import-tools";
import { DashboardHeading } from "@/components/dashboard-ui";
import { importTeacherQuestions } from "./actions";

export default async function TeacherImportPage({searchParams}:{searchParams:Promise<{error?:string;success?:string;page?:string}>}){
 const teacher=await requireUser();
 if(teacher.role!=="TEACHER")redirect("/dashboard");
 const p=await searchParams;
 const raw=Number(p.page??1);
 const page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,10000):1;
 const historyWhere={actorId:teacher.id,action:"QUESTION_IMPORT"};
 const scope=await getCurriculumScope(prisma,teacher);
 const [subjects,topics,history,total]=await Promise.all([
  prisma.subject.findMany({where:curriculumSubjectWhere(scope),include:{educationLevel:true,class:true},orderBy:[{educationLevel:{sortOrder:"asc"}},{class:{sortOrder:"asc"}},{name:"asc"}]}),
  prisma.topic.findMany({select:{id:true,subjectId:true,name:true},orderBy:{name:"asc"}}),
  prisma.auditLog.findMany({where:historyWhere,orderBy:{createdAt:"desc"},skip:(page-1)*20,take:20,select:{id:true,resourceId:true,createdAt:true}}),
  prisma.auditLog.count({where:historyWhere})
 ]);
 return <div className="dashboard-page question-import-page">
  <DashboardHeading title="Impor soal" description="Tambahkan banyak soal sekaligus dari Excel atau CSV sebagai draf atau langsung terbit." actions={<Link href="/guru/soal" className="btn btn-outline-secondary btn-sm"><i className="fa-solid fa-arrow-left mr-2" aria-hidden="true"/>Manajemen soal</Link>}/>
  {p.error&&<p role="alert" className="alert alert-danger">{p.error}</p>}
  {p.success&&<p role="status" className="alert alert-success">{p.success} soal berhasil diimpor.</p>}
  <div className="question-import-grid question-import-grid-with-export">
   <QuestionImportTools template={{excel:"/api/guru/import-template?format=xlsx",csv:"/api/guru/import-template?format=csv"}}/>
   <section className="dashboard-panel question-import-panel question-import-upload">
    <h2>Unggah file soal</h2>
    <p className="mt-2 mb-5 text-sm leading-relaxed text-slate-600">Satu unggahan untuk satu mata pelajaran dan topik.</p>
    <ImportQuestionForm subjects={subjects.map(s=>({id:s.id,name:s.name,levelId:s.educationLevelId,levelName:s.educationLevel.name,classId:s.classId,className:s.class?.name??null}))} topics={topics.filter(t=>subjects.some(s=>s.id===t.subjectId))} action={importTeacherQuestions} previewUrl="/api/guru/import-preview"/>
   </section>
   <QuestionExportTools own links={{excel:"/api/guru/export?format=xlsx",csv:"/api/guru/export?format=csv"}}/>
  </div>
  <section className="dashboard-panel question-import-panel mt-6"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="text-lg font-bold">Riwayat impor</h2><p className="mt-1 text-sm text-slate-600">Daftar unggahan yang berhasil kamu kirim. Akun guru lain tidak ditampilkan.</p></div><span className="badge text-bg-light self-start">{total} impor</span></div>
   {history.length?<div className="mt-4 overflow-x-auto"><table className="table align-middle mb-0"><thead><tr><th scope="col">Waktu (WIB)</th><th scope="col">Jumlah soal</th><th scope="col">Hasil impor</th></tr></thead><tbody>{history.map(h=><tr key={h.id}><td>{h.createdAt.toLocaleString("id-ID",{timeZone:"Asia/Jakarta",dateStyle:"medium",timeStyle:"short"})}</td><td>{Number.isSafeInteger(Number(h.resourceId))?Number(h.resourceId):"—"}</td><td><span className="badge text-bg-success">Berhasil diimpor</span></td></tr>)}</tbody></table></div>:<p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Belum ada riwayat impor.</p>}
   <nav className="mt-4 flex flex-wrap justify-between gap-3">{page>1&&<Link className="btn btn-outline-secondary btn-sm" href={"/guru/impor?page="+(page-1)}>Sebelumnya</Link>}{page*20<total&&<Link className="btn btn-outline-secondary btn-sm" href={"/guru/impor?page="+(page+1)}>Berikutnya</Link>}</nav>
  </section>
 </div>;
}
