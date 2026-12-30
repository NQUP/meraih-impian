"use server";
import {getCurriculumScope,permitsSubject} from "@/lib/teacher-curriculum";
import {z} from "zod";
import {requireUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {redirect} from "next/navigation";
import {cleanQuery,pageNumber} from "@/lib/guided-learning";

export async function findPackageQuestions(subjectId:string,topicId:string,query:string,requested:number){
 const user=await requireUser();
 if(user.role!=="ADMIN"&&user.role!=="TEACHER")redirect("/dashboard");
 if(!z.string().uuid().safeParse(subjectId).success||topicId&&!z.string().uuid().safeParse(topicId).success)return {rows:[],total:0,page:1};
 if(!permitsSubject(await getCurriculumScope(prisma,user),subjectId))return {rows:[],total:0,page:1};
 const q=cleanQuery(query),limit=40;
 const where={subjectId,status:"PUBLISHED" as const,...(topicId?{topicId}:{}),...(q?{OR:[{code:{contains:q,mode:"insensitive" as const}},{content:{contains:q,mode:"insensitive" as const}}]}:{})};
 const total=await prisma.question.count({where}),page=Math.min(pageNumber(requested),Math.max(1,Math.ceil(total/limit)));
 const rows=await prisma.question.findMany({where,orderBy:[{code:"asc"},{id:"asc"}],skip:(page-1)*limit,take:limit,select:{id:true,code:true,content:true,status:true}});
 return {rows,total,page};
}
