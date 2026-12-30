import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { ImportQuestionForm } from "@/components/import-question-form";
import { QuestionImportTools, QuestionExportTools } from "@/components/question-import-tools";
import { DashboardHeading } from "@/components/dashboard-ui";
import { importQuestions } from "./actions";

export default async function ImportPage({searchParams}:{searchParams:Promise<{error?:string;success?:string}>}){
  await requireAdmin();
  const [subjects,topics,p]=await Promise.all([
    prisma.subject.findMany({include:{educationLevel:true,class:true},orderBy:[{educationLevel:{sortOrder:"asc"}},{class:{sortOrder:"asc"}},{name:"asc"}]}),
    prisma.topic.findMany({select:{id:true,subjectId:true,name:true},orderBy:{name:"asc"}}),
    searchParams
  ]);

  return <div className="dashboard-page question-import-page">
    <DashboardHeading title="Impor bank soal" description="Tambahkan banyak soal sekaligus dari Excel atau CSV. Soal masuk antrean review sebelum diterbitkan." actions={
      <Link href="/admin/soal" className="btn btn-outline-secondary btn-sm"><i className="fa-solid fa-arrow-left mr-2" aria-hidden="true"/>Manajemen soal</Link>
    }/>
    {p.error?<p role="alert" className="alert alert-danger">{p.error}</p>:p.success?<p role="status" className="alert alert-success">{p.success} soal berhasil diimpor.</p>:null}
    <div className="question-import-grid question-import-grid-with-export">
      <QuestionImportTools template={{excel:"/api/admin/export?kind=template&format=xlsx",csv:"/api/admin/export?kind=template"}}/>
      <section className="dashboard-panel question-import-panel question-import-upload">
        <h2>Unggah file soal</h2>
        <p className="mt-2 mb-5 text-sm leading-relaxed text-slate-600">Satu unggahan untuk satu mata pelajaran dan topik.</p>
        <ImportQuestionForm subjects={subjects.map(s=>({id:s.id,name:s.name,levelId:s.educationLevelId,levelName:s.educationLevel.name,classId:s.classId,className:s.class?.name??null}))} topics={topics} action={importQuestions} previewUrl="/api/admin/import-preview"/>
      </section>
      <QuestionExportTools links={{excel:"/api/admin/export?kind=questions&format=xlsx",csv:"/api/admin/export?kind=questions"}}/>
    </div>
  </div>;
}
