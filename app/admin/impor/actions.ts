"use server";
import { requireAdmin } from "@/lib/auth";
import { saveQuestionImport,questionImportError } from "@/lib/question-import";
import { allowRequest } from "@/lib/rate-limit";
import { redirect } from "next/navigation";
export async function importQuestions(form:FormData){
 const admin=await requireAdmin();
 if(!await allowRequest("question-import",admin.id,20,60000))redirect("/admin/impor?error=Coba+lagi+nanti");
 let count:number;
 try{count=await saveQuestionImport(admin.id,form);}
 catch(error){redirect("/admin/impor?error="+encodeURIComponent(questionImportError(error)));}
 redirect("/admin/impor?success="+count);
}
