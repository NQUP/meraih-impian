import {duplicateQuestion} from "@/app/duplicate-actions";
import {ConfirmSubmit} from "@/components/confirm-submit";
import {deleteTeacherQuestion} from "@/app/guru/soal/actions";
import {curriculumSubjectWhere,getCurriculumScope,permitsSubject} from "@/lib/teacher-curriculum";
import {BackLink} from "@/components/workspace-controls";
import {notFound,redirect} from "next/navigation";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {TeacherQuestionEditor,type QuestionDraft} from "@/components/teacher-question-editor";
export async function TeacherQuestionPage({id}:{id?:string}){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 if(id&&!z.string().uuid().safeParse(id).success)notFound();
 const scope=await getCurriculumScope(prisma,user);
 const [q,levels,classes,subjects,topics]=await Promise.all([id?prisma.question.findFirst({where:{id,createdById:user.id},include:{options:true}}):null,prisma.educationLevel.findMany({select:{id:true,name:true},orderBy:{sortOrder:"asc"}}),prisma.class.findMany({select:{id:true,name:true,educationLevelId:true},orderBy:{sortOrder:"asc"}}),prisma.subject.findMany({where:curriculumSubjectWhere(scope),select:{id:true,name:true,educationLevelId:true,classId:true},orderBy:{name:"asc"}}),prisma.topic.findMany({select:{id:true,name:true,subjectId:true},orderBy:{name:"asc"}})]);
 if(id&&!q)notFound();
 if(q&&!permitsSubject(scope,q.subjectId))redirect("/guru/soal?error=Soal+di+luar+penugasan.+Hubungi+admin.");
 const val=(l:string)=>q?.options.find(o=>o.label===l)?.content??"";
 const draft:QuestionDraft={id:q?.id,version:q?.updatedAt.toISOString(),reviewNote:q?.reviewNote,imageUrl:q?.imageUrl,code:q?.code??"",educationLevelId:q?.educationLevelId??(subjects.length===1?subjects[0].educationLevelId:""),classId:q?.classId??(subjects.length===1?subjects[0].classId??"":""),subjectId:q?.subjectId??(subjects.length===1?subjects[0].id:""),topicId:q?.topicId??"",difficulty:String(q?.difficulty??1),semester:q?.semester?String(q.semester):"",curriculum:q?.curriculum??"",content:q?.content??"",optionA:val("A"),optionB:val("B"),optionC:val("C"),optionD:val("D"),optionE:val("E"),questionType:q?.questionType??"SINGLE_CHOICE",correctAnswer:q?.correctAnswer??"A",explanation:q?.explanation??"",status:q?.status==="PUBLISHED"?"PUBLISHED":"DRAFT"};
 return <div className="dashboard-page max-w-4xl"><BackLink href="/guru/soal">Manajemen soal</BackLink><DashboardHeading title={q?"Edit soal":"Tulis soal baru"} description="Simpan draf atau terbitkan langsung. Kode soal dibuat otomatis." actions={q&&<><ConfirmSubmit action={duplicateQuestion} fields={{id:q.id}} label="Duplikat" title="Salin soal?" description="Salinan baru menjadi draf dengan kode otomatis." className="btn btn-outline-primary btn-sm"/>{q.status==="DRAFT"&&<ConfirmSubmit action={deleteTeacherQuestion} fields={{id:q.id,version:q.updatedAt.toISOString()}} title="Hapus soal?" label="Hapus soal" description="Draf akan dihapus permanen jika belum digunakan."/>}</>}/><DashboardPanel title="Detail soal">{subjects.length?<TeacherQuestionEditor userId={user.id} key={q?.id??"new"} master={{levels:levels.filter(l=>subjects.some(s=>s.educationLevelId===l.id)),classes:classes.filter(c=>subjects.some(s=>s.educationLevelId===c.educationLevelId&&(!s.classId||s.classId===c.id))),subjects,topics:topics.filter(t=>subjects.some(s=>s.id===t.subjectId))}} initial={draft}/>:<p className="alert alert-info">Belum ada penugasan mata pelajaran. Hubungi admin.</p>}</DashboardPanel></div>;
}
