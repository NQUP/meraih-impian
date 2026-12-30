import {MutationForm} from "@/components/mutation-form";
import Link from "next/link";
import {notFound} from "next/navigation";
import {prisma} from "@/lib/prisma";
import {createQuestionAction,updateQuestionAction,deleteResourceAction} from "@/app/actions";
import {QuestionAnswerFields} from "./question-answer-fields";
import {QuestionImageField} from "./question-image-field";
import {DashboardHeading,DashboardPanel} from "./dashboard-ui";
import {BackLink,Feedback} from "./workspace-controls";
import {AdminQuestionMetadata} from "./admin-question-metadata";
import {ConfirmSubmit} from "./confirm-submit";
import {SubmitButton} from "./submit-button";

export async function AdminQuestionEditorPage({id,error}:{id?:string;error?:string}){
 const [q,levels,classes,subjects,topics]=await Promise.all([
  id?prisma.question.findUnique({where:{id},include:{options:{orderBy:{sortOrder:"asc"}}}}):null,
  prisma.educationLevel.findMany({select:{id:true,name:true},orderBy:{sortOrder:"asc"}}),
  prisma.class.findMany({select:{id:true,name:true,educationLevelId:true},orderBy:{sortOrder:"asc"}}),
  prisma.subject.findMany({select:{id:true,name:true,educationLevelId:true,classId:true},orderBy:{name:"asc"}}),
  prisma.topic.findMany({select:{id:true,name:true,subjectId:true},orderBy:{name:"asc"}})
 ]);
 if(id&&!q)notFound();
 return <div className="dashboard-page max-w-4xl"><BackLink href="/admin/soal">Bank soal</BackLink>
  <DashboardHeading title={q?"Edit soal":"Tulis soal baru"} description={q?q.code:"Tentukan pelajaran, isi pertanyaan dan jawaban."} actions={q&&<ConfirmSubmit action={deleteResourceAction} fields={{resource:"question",id:q.id}} title="Hapus soal?" label="Hapus soal" description="Soal akan dihapus permanen jika belum digunakan oleh data lain."/>}/>
  <Feedback error={error}/>
  <DashboardPanel title="Detail soal">
   {q?.reviewNote&&<p className="alert alert-warning">Catatan revisi: {q.reviewNote}</p>}
   <MutationForm action={q?updateQuestionAction:createQuestionAction} className="space-y-5">
    {q&&<input type="hidden" name="id" value={q.id}/>}
    <div className="form-grid">
     <label className="field"><span>Kode unik</span><input className="form-control" name="code" defaultValue={q?.code} minLength={3} maxLength={64} required placeholder="MAT-001"/></label>
     <label className="field"><span>Kesulitan</span><select name="difficulty" className="form-select" defaultValue={q?.difficulty??1}><option value="1">Mudah</option><option value="2">Sedang</option><option value="3">Sulit</option></select></label>
     <AdminQuestionMetadata levels={levels} classes={classes} subjects={subjects} topics={topics} initial={q??undefined}/>
     <label className="field"><span>Semester</span><select className="form-select" name="semester" defaultValue={q?.semester??""}><option value="">Umum</option><option>1</option><option>2</option></select></label>
     <label className="field"><span>Kurikulum (opsional)</span><input name="curriculum" className="form-control" defaultValue={q?.curriculum??""} maxLength={80}/></label>
    </div>
    <section className="border-t pt-4"><h3 className="mb-3 font-semibold">Pertanyaan dan jawaban</h3><label className="field mb-3"><span>Isi pertanyaan</span><textarea className="form-control" name="content" defaultValue={q?.content} minLength={10} required rows={4}/><small className="text-slate-500">Tulis rumus dengan sintaks KaTeX, misalnya <code>{String.raw`\(\frac{1}{2}\)`}</code>.</small></label>
     <div className="form-grid"><QuestionImageField initial={q?.imageUrl??""}/><QuestionAnswerFields initialType={q?.questionType} initialKey={q?.correctAnswer} initialOptions={q?.options.map(o=>({label:o.label,content:o.content}))}/><label className="field field-wide"><span>Pembahasan</span><textarea className="form-control" name="explanation" defaultValue={q?.explanation??""} required rows={4}/></label></div>
    </section>
    <section className="border-t pt-4"><label className="field max-w-sm"><span>Status publikasi</span><select name="status" className="form-select" defaultValue={q?.status??"DRAFT"}><option value="DRAFT">Draf</option><option value="REVIEW">Menunggu review</option><option value="PUBLISHED">Terbit</option></select><small className="text-slate-500">Hanya soal berstatus Terbit yang dapat digunakan siswa.</small></label><div className="mt-4 flex flex-wrap gap-2"><SubmitButton>Simpan soal</SubmitButton><Link href="/admin/soal" className="btn btn-outline-secondary">Batal</Link></div></section>
   </MutationForm>
  </DashboardPanel>
 </div>;
}
