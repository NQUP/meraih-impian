import "server-only";
import { getSession } from "@/lib/auth";
import { prepareQuestionImport, questionImportError } from "@/lib/question-import";
import { allowRequest } from "@/lib/rate-limit";

export async function previewQuestionImport(req:Request,role:"ADMIN"|"TEACHER"){
 const user=await getSession();
 if(user?.role!==role)return Response.json({error:"Forbidden"},{status:403});
 if(Number(req.headers.get("content-length"))>600000)return Response.json({error:"File terlalu besar."},{status:413});
 if(!await allowRequest("import-preview",user.id,20,60000))return Response.json({error:"Coba lagi nanti."},{status:429});
 try{
  const {prepared}=await prepareQuestionImport(await req.formData());
  return Response.json({count:prepared.length,rows:prepared.map(q=>({
   code:q.code,content:q.content,correctAnswer:q.correctAnswer,difficulty:q.difficulty,
   options:(["A","B","C","D"] as const).map(label=>({label,content:q[`option${label}`]})),
   explanation:q.explanation
  }))});
 }catch(error){
  return Response.json({error:questionImportError(error,"File tidak dapat diproses.")},{status:400});
 }
}
