import {TeacherQuestionPage} from "@/components/teacher-question-page";
export default async function EditQuestion({params}:{params:Promise<{id:string}>}){return <TeacherQuestionPage id={(await params).id}/>;}
