import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {getCurriculumScope,curriculumContentWhere} from "@/lib/teacher-curriculum";
import {questionExportResponse} from "@/lib/question-export";
export async function GET(request:Request){
 const user=await getSession();
 if(user?.role!=="TEACHER")return new Response("Forbidden",{status:403});
 const scope=await getCurriculumScope(prisma,user);
 return questionExportResponse({createdById:user.id,...curriculumContentWhere(scope)},new URL(request.url).searchParams.get("format"));
}
