import writeExcelFile from "write-excel-file/node";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { csvCell } from "@/lib/csv";
import {questionExportResponse} from "@/lib/question-export";
import { reportFilters } from "@/lib/report-filters";
import { questionTemplateResponse } from "@/lib/question-template";
export async function GET(request:Request){
 const session=await getSession();
 if(session?.role!=="ADMIN")return new Response("Forbidden",{status:403});
 const params=new URL(request.url).searchParams;const kind=params.get("kind");
 let rows:unknown[][];
 if(kind==="template")return questionTemplateResponse(params.get("format"));
 if(kind==="questions")return questionExportResponse({},params.get("format"));
 if(kind==="results"){
  const attempts=await prisma.quizAttempt.findMany({where:reportFilters(Object.fromEntries(params)).where,include:{quiz:true,task:{select:{title:true}},user:{select:{name:true}}},orderBy:{completedAt:"desc"}});
  rows=[["Nama","Paket","Nilai","Benar","Total","Tanggal"],...attempts.map(a=>[a.user.name,a.task?.title??a.quiz.title,a.score,a.correctCount,a.totalCount,a.completedAt?.toISOString()])];
 }else return new Response("Not found",{status:404});
 if(params.get("format")==="xlsx"){
  const data=rows.map((row,i)=>row.map(v=>i===0?{value:String(v??""),fontWeight:"bold" as const}:typeof v==="number"?v:String(v??"")));
  const bytes=await writeExcelFile(data,{sheet:"Meraih Impian",stickyRowsCount:1,columns:rows[0].map(()=>({width:24}))}).toBuffer();
  return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":`attachment; filename="meraih-impian-${kind}.xlsx"`,"Cache-Control":"no-store"}});
 }
 return new Response("\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="meraih-impian-${kind}.csv"`,"Cache-Control":"no-store"}});
}
