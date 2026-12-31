import {duplicateQuestion} from "@/app/duplicate-actions";
import {AdminQuestionForm} from "./admin-question-form";
import {requireAdmin} from "@/lib/auth";
import {notFound} from "next/navigation";
import {prisma} from "@/lib/prisma";
import {deleteResourceAction} from "@/app/actions";
import {DashboardHeading,DashboardPanel} from "./dashboard-ui";
import {BackLink,Feedback} from "./workspace-controls";
import {ConfirmSubmit} from "./confirm-submit";

export async function AdminQuestionEditorPage({id,error}:{id?:string;error?:string}){
 const admin=await requireAdmin();
 const [q,levels,classes,subjects,topics]=await Promise.all([
  id?prisma.question.findUnique({where:{id},include:{options:{orderBy:{sortOrder:"asc"}}}}):null,
  prisma.educationLevel.findMany({select:{id:true,name:true},orderBy:{sortOrder:"asc"}}),
  prisma.class.findMany({select:{id:true,name:true,educationLevelId:true},orderBy:{sortOrder:"asc"}}),
  prisma.subject.findMany({select:{id:true,name:true,educationLevelId:true,classId:true},orderBy:{name:"asc"}}),
  prisma.topic.findMany({select:{id:true,name:true,subjectId:true},orderBy:{name:"asc"}})
 ]);
 if(id&&!q)notFound();
 const option=(label:string)=>q?.options.find(o=>o.label===label)?.content??"";
 return <div className="dashboard-page max-w-4xl"><BackLink href="/admin/soal">Bank soal</BackLink>
  <DashboardHeading title={q?"Edit soal":"Tulis soal baru"} description={q?q.code:"Tentukan pelajaran, isi pertanyaan dan jawaban."} actions={q&&<><ConfirmSubmit action={duplicateQuestion} fields={{id:q.id}} label="Duplikat" title="Salin soal?" description="Salinan baru menjadi draf dengan kode otomatis." className="btn btn-outline-primary btn-sm"/><ConfirmSubmit action={deleteResourceAction} fields={{resource:"question",id:q.id}} title="Hapus soal?" label="Hapus soal" description="Soal akan dihapus permanen jika belum digunakan oleh data lain."/></>}/>
  <Feedback error={error}/>
  <DashboardPanel title="Detail soal">
   {q?.reviewNote&&<p className="alert alert-warning">Catatan revisi: {q.reviewNote}</p>}
   <AdminQuestionForm userId={admin.id} master={{levels,classes,subjects,topics}} initial={{id:q?.id,version:q?.updatedAt.toISOString(),code:q?.code??"",imageUrl:q?.imageUrl,educationLevelId:q?.educationLevelId??"",classId:q?.classId??"",subjectId:q?.subjectId??"",topicId:q?.topicId??"",difficulty:String(q?.difficulty??1),semester:q?.semester?String(q.semester):"",curriculum:q?.curriculum??"",content:q?.content??"",optionA:option("A"),optionB:option("B"),optionC:option("C"),optionD:option("D"),optionE:option("E"),questionType:q?.questionType??"SINGLE_CHOICE",correctAnswer:q?.correctAnswer??"A",explanation:q?.explanation??"",status:q?.status==="PUBLISHED"?"PUBLISHED":"DRAFT"}}/>
  </DashboardPanel>
 </div>;
}
