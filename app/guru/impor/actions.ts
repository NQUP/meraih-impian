"use server";
import { requireUser } from "@/lib/auth";
import { saveQuestionImport, questionImportError } from "@/lib/question-import";
import { allowRequest } from "@/lib/rate-limit";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function importTeacherQuestions(form:FormData){
 const teacher=await requireUser();
 if(teacher.role!=="TEACHER")redirect("/dashboard");
 if(!await allowRequest("question-import",teacher.id,20,60000))redirect("/guru/impor?error=Coba+lagi+nanti");
 let count:number;
 try{count=await saveQuestionImport(teacher,form);}
 catch(error){redirect("/guru/impor?error="+encodeURIComponent(questionImportError(error)));}
 revalidatePath("/guru/soal");
 revalidatePath("/admin/soal");revalidatePath("/bank-soal");revalidatePath("/latihan/acak");
 redirect("/guru/impor?success="+count);
}
