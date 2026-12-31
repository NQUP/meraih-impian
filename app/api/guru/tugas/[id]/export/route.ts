import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {z} from "zod";
import writeExcelFile from "write-excel-file/node";
import {csvCell} from "@/lib/csv";
import {dateWib,taskState,taskLabels} from "@/lib/guided-learning";
import {finishAttempt} from "@/lib/attempts";
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 const user=await getSession();if(user?.role!=="TEACHER")return new Response("Forbidden",{status:403});
 const {id}=await params;if(!z.string().uuid().safeParse(id).success)return new Response("Not found",{status:404});
 const t=await prisma.learningTask.findFirst({where:{id,teacherId:user.id},select:{id:true,dueAt:true,cancelledAt:true,recipients:{where:{assignment:{student:{role:"STUDENT",disabledAt:null}}},select:{studentId:true,assignment:{select:{student:{select:{name:true}}}}}}}});
 if(!t)return new Response("Not found",{status:404});
 const where={taskId:id,userId:{in:t.recipients.map(r=>r.studentId)}};
 const expired=await prisma.quizAttempt.findMany({where:{...where,status:"IN_PROGRESS",expiresAt:{lte:new Date()}},select:{id:true,userId:true}});
 for(const a of expired)await finishAttempt(a.userId,a.id,[]);
 const results=await prisma.quizAttempt.findMany({where,select:{userId:true,status:true,score:true,correctCount:true,totalCount:true,completedAt:true}});
 const lookup=new Map(results.map(a=>[a.userId,a]));const now=new Date();
 const rows=[["Nama","Status","Nilai","Benar","Total","Dikumpulkan"],...t.recipients.map(r=>{const a=lookup.get(r.studentId),done=a?.status==="COMPLETED";return [r.assignment.student.name,taskLabels[taskState(t,a,now)].label,done?Math.round(a.score):"",done?a.correctCount:"",done?a.totalCount:"",a?.completedAt?dateWib(a.completedAt):""]})];
 if(new URL(req.url).searchParams.get("format")==="xlsx"){const bytes=await writeExcelFile(rows.map((row,i)=>row.map(v=>i===0?{value:String(v),fontWeight:"bold" as const}:v)),{sheet:"Hasil tugas",stickyRowsCount:1,columns:[{width:28},{width:22},{width:12},{width:12},{width:12},{width:28}]}).toBuffer();return new Response(new Uint8Array(bytes),{headers:{"content-type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","content-disposition":'attachment; filename="hasil-tugas.xlsx"',"cache-control":"no-store"}});}
 return new Response("\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n"),{headers:{"content-type":"text/csv; charset=utf-8","content-disposition":'attachment; filename="hasil-tugas.csv"',"cache-control":"no-store"}});
}
