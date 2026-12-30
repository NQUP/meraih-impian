import {requireAdmin} from "@/lib/auth";
import {AdminQuestionEditorPage} from "@/components/admin-question-editor-page";
export default async function NewQuestionPage({searchParams}:{searchParams:Promise<{error?:string}>}){
 await requireAdmin();
 return <AdminQuestionEditorPage error={(await searchParams).error}/>;
}
