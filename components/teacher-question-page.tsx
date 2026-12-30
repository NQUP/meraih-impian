import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {DashboardHeading,DashboardPanel} from "@/components/dashboard-ui";
import {TeacherQuestionEditor,type QuestionDraft} from "@/components/teacher-question-editor";
export async function TeacherQuestionPage({id}:{id?:string}){
 const user=await requireUser();if(user.role!=="TEACHER")redirect("/dashboard");
 if(id&&!z.string().uuid().safeParse(id).success)notFound();
 const [q,levels,classes,subjects,topics]=await Promise.all([id?prisma.question.findFirst({where:{id,createdById:user.id,status:{not:"PUBLISHED"}},include:{options:true}}):null,prisma.educationLevel.findMany({select:{id:true,name:true},orderBy:{sortOrder:"asc"}}),prisma.class.findMany({select:{id:true,name:true,educationLevelId:true},orderBy:{sortOrder:"asc"}}),prisma.subject.findMany({select:{id:true,name:true,educationLevelId:true,classId:true},orderBy:{name:"asc"}}),prisma.topic.findMany({select:{id:true,name:true,subjectId:true},orderBy:{name:"asc"}})]);
 if(id&&!q)notFound();
 const val=(l:string)=>q?.options.find(o=>o.label===l)?.content??"";
 const draft:QuestionDraft={id:q?.id,version:q?.updatedAt.toISOString(),reviewNote:q?.reviewNote,imageUrl:q?.imageUrl,code:q?.code??"",educationLevelId:q?.educationLevelId??"",classId:q?.classId??"",subjectId:q?.subjectId??"",topicId:q?.topicId??"",difficulty:String(q?.difficulty??1),semester:q?.semester?String(q.semester):"",curriculum:q?.curriculum??"",content:q?.content??"",optionA:val("A"),optionB:val("B"),optionC:val("C"),optionD:val("D"),optionE:val("E"),questionType:q?.questionType??"SINGLE_CHOICE",correctAnswer:q?.correctAnswer??"A",explanation:q?.explanation??"",status:q?.status==="DRAFT"?"DRAFT":"REVIEW"};
 return <div className="dashboard-page max-w-4xl"><Link href="/guru/soal" className="text-sm font-semibold text-teal-800">← Manajemen soal</Link><DashboardHeading title={q?"Edit soal":"Tulis soal baru"} description="Simpan draf atau ajukan soal untuk ditinjau admin."/><DashboardPanel title="Detail soal"><TeacherQuestionEditor master={{levels,classes,subjects,topics}} initial={draft}/></DashboardPanel></div>;
}
