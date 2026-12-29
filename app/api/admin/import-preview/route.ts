import { getSession } from "@/lib/auth";
import { prepareQuestionImport } from "@/lib/question-import";
import { allowRequest } from "@/lib/rate-limit";
export async function POST(req:Request){
 const user=await getSession();if(user?.role!=="ADMIN")return Response.json({error:"Forbidden"},{status:403});
 if(Number(req.headers.get("content-length"))>600000)return Response.json({error:"File terlalu besar"},{status:413});
 if(!await allowRequest("import-preview",user.id,20,60000))return Response.json({error:"Coba lagi nanti."},{status:429});
 try{
  const {prepared}=await prepareQuestionImport(await req.formData());
  return Response.json({count:prepared.length,rows:prepared.map(q=>({code:q.code,content:q.content,correctAnswer:q.correctAnswer,difficulty:q.difficulty}))});
 }catch(error){return Response.json({error:error instanceof Error&&!error.message.includes("prisma.")?error.message.slice(0,240):"File tidak dapat diproses."},{status:400});}
}
