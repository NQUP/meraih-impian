import { getSession } from "@/lib/auth";
import { questionTemplateResponse } from "@/lib/question-template";
export async function GET(req:Request){
 const user=await getSession();
 if(user?.role!=="TEACHER")return new Response("Forbidden",{status:403});
 return questionTemplateResponse(new URL(req.url).searchParams.get("format"));
}
